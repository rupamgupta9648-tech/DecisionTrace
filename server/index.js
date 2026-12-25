import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import {
  analyzeMeetingWithGemini,
  isValidIsoDate,
  verifyExactSourceQuote,
} from './services/geminiAnalyzer.js';
import { requireAuth } from './middleware/requireAuth.js';
import { createUserRateLimiter } from './middleware/userRateLimit.js';
import { getSupabaseAdmin, isSupabaseConfigured } from './services/supabaseAdmin.js';
import {
  cleanText,
  isUuid,
  validateLegacyWorkspace,
  validateReviewedMeeting,
} from './services/apiValidation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Explicitly load environment variables from server/.env
dotenv.config({ path: path.resolve(__dirname, '.env'), quiet: true });

const app = express();
const PORT = Number(process.env.PORT) || 5001;
const MAX_TRANSCRIPT_LENGTH = 100000;
const limitGeminiAnalysis = createUserRateLimiter();

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL] : []),
];

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser requests (e.g., curl, health checks) and approved Vite origins
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '2mb' }));

function redactSecrets(text) {
  const key = process.env.GEMINI_API_KEY?.trim();
  let safe = String(text || '');
  if (key) {
    safe = safe.replaceAll(key, '[REDACTED]');
  }
  return safe;
}

// Health check endpoint (never exposes secrets or environment values)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', databaseConfigured: isSupabaseConfigured() });
});

function databaseFailure(res, operation, error) {
  console.error(`[${operation}] Supabase request failed`, error?.code || 'unknown');
  const status = error?.code === '23505' ? 409 : 500;
  return res.status(status).json({
    error: status === 409 ? 'A conflicting record already exists.' : 'The database request could not be completed.',
  });
}

function mapMeeting(record) {
  return {
    id: record.id,
    title: record.title,
    date: record.meeting_date,
    duration: '',
    participants: record.participants || [],
    status: record.status,
    summary: record.summary,
    transcript: record.transcript,
    isSample: false,
  };
}

function mapDecision(record) {
  const events = [...(record.decision_events || [])].sort((a, b) =>
    (a.created_at || '').localeCompare(b.created_at || '')
  );
  const versions = Array.isArray(record.version_history) && record.version_history.length
    ? record.version_history
    : events.map((event, index) => ({
        version: `v${index + 1}.0`,
        date: event.created_at?.slice(0, 10),
        author: event.actor || 'Workspace member',
        note: event.description || event.title,
        status: event.event_type === 'created' ? record.status : event.event_type,
      }));

  return {
    id: record.id,
    title: record.title,
    summary: record.description,
    reasoning: record.rationale,
    alternatives: record.alternatives || [],
    evidenceQuote: record.source_quote || '',
    evidenceSpeaker: record.source_speaker,
    evidenceTimestamp: record.source_timestamp,
    supportingQuotes: record.supporting_quotes || [],
    meetingId: record.meeting_id,
    meetingTitle: record.meetings?.title || '',
    date: record.meetings?.meeting_date || record.created_at?.slice(0, 10),
    owner: record.owner || 'Unassigned',
    approvedBy: record.approved_by || 'Not recorded',
    relatedTaskId: null,
    status: record.status,
    confidence: record.confidence,
    sourceType: record.source_type,
    deadline: record.deadline,
    versions,
    isSample: false,
  };
}

function mapTask(record) {
  return {
    id: record.id,
    title: record.title,
    description: record.description,
    owner: record.owner || 'Unassigned',
    meetingId: record.meeting_id,
    meetingTitle: record.meetings?.title || 'Manual entry',
    decisionId: record.decision_id,
    decisionTitle: record.decisions?.title || '',
    dueDate: record.due_date,
    status: record.status,
    isSample: false,
  };
}

function mapTimelineEvent(record) {
  return {
    id: record.id,
    type: record.event_type,
    date: record.created_at?.slice(0, 10),
    title: record.title,
    description: record.description,
    decisionId: record.decision_id,
    actor: record.actor,
    isSample: false,
  };
}

async function loadProfile(user) {
  const client = getSupabaseAdmin();
  const { data: existing, error: readError } = await client
    .from('profiles')
    .select('id, full_name, email, role, workspace_name')
    .eq('id', user.id)
    .maybeSingle();
  if (readError) return { data: null, error: readError };
  if (existing) return { data: existing, error: null };

  const { data, error } = await client
    .from('profiles')
    .insert({
      id: user.id,
      full_name: user.user_metadata?.full_name || '',
      email: user.email || '',
    })
    .select('id, full_name, email, role, workspace_name')
    .single();
  return { data, error };
}

const authenticated = (handler, middleware = []) => [requireAuth, ...middleware, handler];

app.get('/api/profile', ...authenticated(async (req, res) => {
  const { data, error } = await loadProfile(req.user);
  if (error) return databaseFailure(res, 'profile-read', error);
  return res.json({ data });
}));

app.patch('/api/profile', ...authenticated(async (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Profile data is invalid.' });
  }
  const patch = {};
  if (body.name !== undefined) {
    const name = cleanText(body.name, { max: 120 });
    if (!name) return res.status(400).json({ error: 'Name is required (120 characters max).' });
    patch.full_name = name;
  }
  if (body.role !== undefined) {
    const role = cleanText(body.role, { max: 80 });
    if (!role) return res.status(400).json({ error: 'Role must be 80 characters or fewer.' });
    patch.role = role;
  }
  if (body.workspaceName !== undefined) {
    const workspaceName = cleanText(body.workspaceName, { max: 120 });
    if (!workspaceName) return res.status(400).json({ error: 'Workspace name is required (120 characters max).' });
    patch.workspace_name = workspaceName;
  }
  if (!Object.keys(patch).length) return res.status(400).json({ error: 'No profile fields were provided.' });

  const client = getSupabaseAdmin();
  const { data, error } = await client
    .from('profiles')
    .update(patch)
    .eq('id', req.user.id)
    .select('id, full_name, email, role, workspace_name')
    .single();
  if (error) return databaseFailure(res, 'profile-update', error);
  return res.json({ data });
}));

app.get('/api/workspace', ...authenticated(async (req, res) => {
  const client = getSupabaseAdmin();
  const [profile, meetings, decisions, tasks, events] = await Promise.all([
    loadProfile(req.user),
    client.from('meetings').select('*').eq('user_id', req.user.id).order('meeting_date', { ascending: false }),
    client.from('decisions').select('*, meetings(title, meeting_date), decision_events(*)')
      .eq('user_id', req.user.id).order('created_at', { ascending: false }),
    client.from('tasks').select('*, meetings(title), decisions(title)')
      .eq('user_id', req.user.id).order('created_at', { ascending: false }),
    client.from('decision_events').select('*').eq('user_id', req.user.id).order('created_at', { ascending: false }),
  ]);
  const failed = [profile, meetings, decisions, tasks, events].find((result) => result.error);
  if (failed) return databaseFailure(res, 'workspace-read', failed.error);
  return res.json({
    data: {
      profile: profile.data,
      meetings: meetings.data.map(mapMeeting),
      decisions: decisions.data.map(mapDecision),
      actions: tasks.data.map(mapTask),
      timeline: events.data.map(mapTimelineEvent),
    },
  });
}));

app.get('/api/meetings', ...authenticated(async (req, res) => {
  const { data, error } = await getSupabaseAdmin()
    .from('meetings').select('*').eq('user_id', req.user.id).order('meeting_date', { ascending: false });
  if (error) return databaseFailure(res, 'meetings-read', error);
  return res.json({ data: data.map(mapMeeting) });
}));

app.get('/api/meetings/:id', ...authenticated(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: 'Meeting ID is invalid.' });
  const client = getSupabaseAdmin();
  const { data, error } = await client.from('meetings').select('*')
    .eq('id', req.params.id).eq('user_id', req.user.id).maybeSingle();
  if (error) return databaseFailure(res, 'meeting-read', error);
  if (!data) return res.status(404).json({ error: 'Meeting not found.' });
  const [decisions, tasks] = await Promise.all([
    client.from('decisions').select('*, meetings(title, meeting_date), decision_events(*)')
      .eq('meeting_id', req.params.id).eq('user_id', req.user.id),
    client.from('tasks').select('*, meetings(title), decisions(title)')
      .eq('meeting_id', req.params.id).eq('user_id', req.user.id),
  ]);
  if (decisions.error || tasks.error) {
    return databaseFailure(res, 'meeting-detail-read', decisions.error || tasks.error);
  }
  return res.json({
    data: {
      ...mapMeeting(data),
      decisions: decisions.data.map(mapDecision),
      actions: tasks.data.map(mapTask),
    },
  });
}));

app.post('/api/meetings', ...authenticated(async (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Meeting data is invalid.' });
  }
  const title = cleanText(body.title, { max: 200 });
  if (!title) return res.status(400).json({ error: 'Meeting title is required (200 characters max).' });
  if (!isValidIsoDate(body.date)) return res.status(400).json({ error: 'Meeting date must be a valid YYYY-MM-DD date.' });
  if (typeof body.transcript !== 'string' || body.transcript.length > MAX_TRANSCRIPT_LENGTH) {
    return res.status(400).json({ error: 'Transcript must be text of 100,000 characters or fewer.' });
  }
  if (!isUuid(body.idempotency_key)) return res.status(400).json({ error: 'Idempotency key is required and must be a UUID.' });
  if (body.summary !== undefined && (typeof body.summary !== 'string' || body.summary.length > 10000)) {
    return res.status(400).json({ error: 'Meeting summary must be 10,000 characters or fewer.' });
  }
  if (body.participants !== undefined &&
      (!Array.isArray(body.participants) || body.participants.some((item) => typeof item !== 'string' || item.length > 120))) {
    return res.status(400).json({ error: 'Participants must be a list of names (120 characters max each).' });
  }

  const client = getSupabaseAdmin();
  const row = {
    user_id: req.user.id,
    title,
    meeting_date: body.date,
    transcript: body.transcript,
    summary: typeof body.summary === 'string' ? body.summary.slice(0, 10000) : '',
    participants: body.participants || [],
    idempotency_key: body.idempotency_key,
  };
  const { data, error } = await client.from('meetings').insert(row).select('*').single();
  if (error?.code === '23505' && body.idempotency_key) {
    const { data: existing, error: readError } = await client.from('meetings').select('*')
      .eq('user_id', req.user.id).eq('idempotency_key', body.idempotency_key).single();
    if (!readError && existing) return res.status(200).json({ data: mapMeeting(existing), already_saved: true });
  }
  if (error) return databaseFailure(res, 'meeting-create', error);
  return res.status(201).json({ data: mapMeeting(data) });
}));

app.put('/api/meetings/:id', ...authenticated(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: 'Meeting ID is invalid.' });
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Meeting data is invalid.' });
  }
  const patch = {};
  if (body.title !== undefined) {
    const title = cleanText(body.title, { max: 200 });
    if (!title) return res.status(400).json({ error: 'Meeting title is required (200 characters max).' });
    patch.title = title;
  }
  if (body.date !== undefined) {
    if (!isValidIsoDate(body.date)) return res.status(400).json({ error: 'Meeting date must be a valid YYYY-MM-DD date.' });
    patch.meeting_date = body.date;
  }
  if (body.transcript !== undefined) {
    if (typeof body.transcript !== 'string' || body.transcript.length > MAX_TRANSCRIPT_LENGTH) {
      return res.status(400).json({ error: 'Transcript must be text of 100,000 characters or fewer.' });
    }
    patch.transcript = body.transcript;
  }
  if (body.summary !== undefined) {
    if (typeof body.summary !== 'string' || body.summary.length > 10000) {
      return res.status(400).json({ error: 'Meeting summary must be 10,000 characters or fewer.' });
    }
    patch.summary = body.summary;
  }
  if (body.participants !== undefined) {
    if (!Array.isArray(body.participants) || body.participants.some((item) => typeof item !== 'string' || item.length > 120)) {
      return res.status(400).json({ error: 'Participants must be a list of names (120 characters max each).' });
    }
    patch.participants = body.participants;
  }
  if (!Object.keys(patch).length) return res.status(400).json({ error: 'No meeting fields were provided.' });

  const { data, error } = await getSupabaseAdmin().from('meetings').update(patch)
    .eq('id', req.params.id).eq('user_id', req.user.id).select('*').maybeSingle();
  if (error) return databaseFailure(res, 'meeting-update', error);
  if (!data) return res.status(404).json({ error: 'Meeting not found.' });
  return res.json({ data: mapMeeting(data) });
}));

app.delete('/api/meetings/:id', ...authenticated(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: 'Meeting ID is invalid.' });
  const { data, error } = await getSupabaseAdmin().from('meetings').delete()
    .eq('id', req.params.id).eq('user_id', req.user.id).select('id').maybeSingle();
  if (error) return databaseFailure(res, 'meeting-delete', error);
  if (!data) return res.status(404).json({ error: 'Meeting not found.' });
  return res.json({ data: { id: data.id } });
}));

app.post('/api/meetings/reviewed', ...authenticated(async (req, res) => {
  const body = req.body;
  const validationError = validateReviewedMeeting(body);
  if (validationError) return res.status(400).json({ error: validationError });
  if (!isUuid(body.idempotency_key)) return res.status(400).json({ error: 'Save request key is invalid.' });
  if ((body.participants || []).some((name) => typeof name !== 'string' || name.length > 120)) {
    return res.status(400).json({ error: 'Participants must be names of 120 characters or fewer.' });
  }
  for (const decision of body.decisions) {
    if (decision.source_quote && !verifyExactSourceQuote(decision.source_quote, body.transcript)) {
      return res.status(400).json({ error: 'A decision quote no longer matches the original transcript.' });
    }
  }

  const preparedDecisions = body.decisions.map((decision) => ({
    title: decision.title.trim(),
    summary: decision.summary?.trim() || '',
    reasoning: decision.reasoning?.trim() || '',
    source_quote: decision.source_quote
      ? verifyExactSourceQuote(decision.source_quote, body.transcript)
      : null,
    source_speaker: decision.source_speaker?.trim() || null,
    source_timestamp: decision.source_timestamp?.trim() || null,
    status: decision.status || 'Proposed',
    owner: decision.owner?.trim() || 'Unassigned',
    confidence: decision.confidence || 'Medium',
    source_type: decision.source_type || 'unknown',
    alternatives: decision.alternatives || [],
    supporting_quotes: decision.supporting_quotes || [],
    deadline: decision.deadline || null,
    action_items: (decision.action_items || []).map((action) => ({
      title: action.title.trim(),
      owner: action.owner?.trim() || 'Unassigned',
      status: action.status || 'To do',
      due_date: action.due_date || null,
    })),
  }));
  const { data, error } = await getSupabaseAdmin().rpc('save_reviewed_meeting', {
    p_user_id: req.user.id,
    p_idempotency_key: body.idempotency_key,
    p_title: body.title.trim(),
    p_meeting_date: body.date,
    p_transcript: body.transcript,
    p_summary: body.summary || '',
    p_participants: body.participants || [],
    p_decisions: preparedDecisions,
  });
  if (error) return databaseFailure(res, 'reviewed-meeting-save', error);
  return res.status(201).json({ data: { id: data } });
}));

app.get('/api/decisions', ...authenticated(async (req, res) => {
  const { data, error } = await getSupabaseAdmin().from('decisions')
    .select('*, meetings(title, meeting_date), decision_events(*)')
    .eq('user_id', req.user.id).order('created_at', { ascending: false });
  if (error) return databaseFailure(res, 'decisions-read', error);
  return res.json({ data: data.map(mapDecision) });
}));

app.get('/api/decisions/:id', ...authenticated(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: 'Decision ID is invalid.' });
  const { data, error } = await getSupabaseAdmin().from('decisions')
    .select('*, meetings(title, meeting_date), decision_events(*)')
    .eq('id', req.params.id).eq('user_id', req.user.id).maybeSingle();
  if (error) return databaseFailure(res, 'decision-read', error);
  if (!data) return res.status(404).json({ error: 'Decision not found.' });
  return res.json({ data: mapDecision(data) });
}));

app.patch('/api/decisions/:id', ...authenticated(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: 'Decision ID is invalid.' });
  const statusValues = new Set(['Proposed', 'Approved', 'Revised', 'Superseded']);
  if (!statusValues.has(req.body?.status)) return res.status(400).json({ error: 'Decision status is invalid.' });

  const client = getSupabaseAdmin();
  const { data: current, error: readError } = await client.from('decisions')
    .select('id, status').eq('id', req.params.id).eq('user_id', req.user.id).maybeSingle();
  if (readError) return databaseFailure(res, 'decision-status-read', readError);
  if (!current) return res.status(404).json({ error: 'Decision not found.' });
  if (current.status === req.body.status) {
    const { data, error } = await client.from('decisions')
      .select('*, meetings(title, meeting_date), decision_events(*)')
      .eq('id', req.params.id).eq('user_id', req.user.id).single();
    if (error) return databaseFailure(res, 'decision-read', error);
    return res.json({ data: mapDecision(data) });
  }

  const { data, error } = await client.from('decisions')
    .update({ status: req.body.status })
    .eq('id', req.params.id).eq('user_id', req.user.id)
    .select('*, meetings(title, meeting_date), decision_events(*)').single();
  if (error) return databaseFailure(res, 'decision-status-update', error);
  return res.json({ data: mapDecision(data) });
}));

app.get('/api/tasks', ...authenticated(async (req, res) => {
  const { data, error } = await getSupabaseAdmin().from('tasks')
    .select('*, meetings(title), decisions(title)')
    .eq('user_id', req.user.id).order('created_at', { ascending: false });
  if (error) return databaseFailure(res, 'tasks-read', error);
  return res.json({ data: data.map(mapTask) });
}));

app.post('/api/tasks', ...authenticated(async (req, res) => {
  const body = req.body;
  const title = cleanText(body?.title, { max: 500 });
  const statuses = new Set(['To do', 'In progress', 'Completed']);
  if (!title) return res.status(400).json({ error: 'Task title is required (500 characters max).' });
  if (!isUuid(body.idempotency_key)) return res.status(400).json({ error: 'Idempotency key is required and must be a UUID.' });
  if (body.status !== undefined && !statuses.has(body.status)) return res.status(400).json({ error: 'Task status is invalid.' });
  if (body.dueDate && !isValidIsoDate(body.dueDate)) return res.status(400).json({ error: 'Task due date must be a valid date.' });
  if (body.decisionId && !isUuid(body.decisionId)) return res.status(400).json({ error: 'Linked decision ID is invalid.' });
  if (body.meetingId && !isUuid(body.meetingId)) return res.status(400).json({ error: 'Linked meeting ID is invalid.' });
  if (body.description !== undefined &&
      (typeof body.description !== 'string' || body.description.length > 5000)) {
    return res.status(400).json({ error: 'Task description must be text of 5,000 characters or fewer.' });
  }
  if (body.owner !== undefined &&
      (typeof body.owner !== 'string' || body.owner.length > 120)) {
    return res.status(400).json({ error: 'Task owner must be text of 120 characters or fewer.' });
  }

  const client = getSupabaseAdmin();
  let linkedMeetingId = body.meetingId || null;
  if (body.decisionId) {
    const { data: decision, error } = await client.from('decisions')
      .select('meeting_id').eq('id', body.decisionId).eq('user_id', req.user.id).maybeSingle();
    if (error) return databaseFailure(res, 'task-decision-check', error);
    if (!decision) return res.status(400).json({ error: 'Linked decision was not found in this workspace.' });
    if (linkedMeetingId && linkedMeetingId !== decision.meeting_id) {
      return res.status(400).json({ error: 'Linked task meeting must match its decision meeting.' });
    }
    linkedMeetingId = decision.meeting_id;
  }
  if (linkedMeetingId) {
    const { data: meeting, error } = await client.from('meetings')
      .select('id').eq('id', linkedMeetingId).eq('user_id', req.user.id).maybeSingle();
    if (error) return databaseFailure(res, 'task-meeting-check', error);
    if (!meeting) return res.status(400).json({ error: 'Linked meeting was not found in this workspace.' });
  }

  const { data, error } = await client.from('tasks').insert({
    user_id: req.user.id,
    idempotency_key: body.idempotency_key,
    title,
    description: typeof body.description === 'string' ? body.description.slice(0, 5000) : '',
    owner: cleanText(body.owner || 'Unassigned', { max: 120 }) || 'Unassigned',
    status: body.status || 'To do',
    due_date: body.dueDate || null,
    decision_id: body.decisionId || null,
    meeting_id: linkedMeetingId,
  }).select('*, meetings(title), decisions(title)').single();
  if (error?.code === '23505') {
    const { data: existing, error: readError } = await client.from('tasks')
      .select('*, meetings(title), decisions(title)')
      .eq('user_id', req.user.id).eq('idempotency_key', body.idempotency_key).single();
    if (!readError && existing) return res.status(200).json({ data: mapTask(existing), already_saved: true });
  }
  if (error) return databaseFailure(res, 'task-create', error);
  return res.status(201).json({ data: mapTask(data) });
}));

app.patch('/api/tasks/:id', ...authenticated(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: 'Task ID is invalid.' });
  const body = req.body;
  const patch = {};
  if (body?.title !== undefined) {
    const title = cleanText(body.title, { max: 500 });
    if (!title) return res.status(400).json({ error: 'Task title is required (500 characters max).' });
    patch.title = title;
  }
  if (body?.owner !== undefined) {
    const owner = cleanText(body.owner, { max: 120 });
    if (!owner) return res.status(400).json({ error: 'Task owner must be 120 characters or fewer.' });
    patch.owner = owner;
  }
  if (body?.status !== undefined) {
    if (!new Set(['To do', 'In progress', 'Completed']).has(body.status)) {
      return res.status(400).json({ error: 'Task status is invalid.' });
    }
    patch.status = body.status;
  }
  if (body?.dueDate !== undefined) {
    if (body.dueDate && !isValidIsoDate(body.dueDate)) return res.status(400).json({ error: 'Task due date must be a valid date.' });
    patch.due_date = body.dueDate || null;
  }
  if (body?.description !== undefined) {
    if (typeof body.description !== 'string' || body.description.length > 5000) {
      return res.status(400).json({ error: 'Task description must be 5,000 characters or fewer.' });
    }
    patch.description = body.description;
  }
  if (!Object.keys(patch).length) return res.status(400).json({ error: 'No task fields were provided.' });
  const { data, error } = await getSupabaseAdmin().from('tasks').update(patch)
    .eq('id', req.params.id).eq('user_id', req.user.id)
    .select('*, meetings(title), decisions(title)').maybeSingle();
  if (error) return databaseFailure(res, 'task-update', error);
  if (!data) return res.status(404).json({ error: 'Task not found.' });
  return res.json({ data: mapTask(data) });
}));

app.delete('/api/tasks/:id', ...authenticated(async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(400).json({ error: 'Task ID is invalid.' });
  const { data, error } = await getSupabaseAdmin().from('tasks').delete()
    .eq('id', req.params.id).eq('user_id', req.user.id).select('id').maybeSingle();
  if (error) return databaseFailure(res, 'task-delete', error);
  if (!data) return res.status(404).json({ error: 'Task not found.' });
  return res.json({ data: { id: data.id } });
}));

app.get('/api/timeline', ...authenticated(async (req, res) => {
  const { data, error } = await getSupabaseAdmin().from('decision_events')
    .select('*').eq('user_id', req.user.id).order('created_at', { ascending: false });
  if (error) return databaseFailure(res, 'timeline-read', error);
  return res.json({ data: data.map(mapTimelineEvent) });
}));

app.post('/api/import/legacy-workspace', ...authenticated(async (req, res) => {
  const body = req.body;
  const validationError = validateLegacyWorkspace(body?.workspace);
  if (validationError) return res.status(400).json({ error: validationError });
  if (!isUuid(body.import_id)) return res.status(400).json({ error: 'Import request ID is invalid.' });

  const workspace = {
    meetings: (body.workspace.meetings || []).filter((item) => item?.isSample !== true),
    decisions: (body.workspace.decisions || []).filter((item) => item?.isSample !== true),
    actions: (body.workspace.actions || []).filter((item) => item?.isSample !== true),
    timeline: (body.workspace.timeline || []).filter((item) => item?.isSample !== true),
  };
  const meetingByLegacyId = new Map(workspace.meetings.map((meeting) => [meeting.id, meeting]));
  for (const decision of workspace.decisions) {
    const meeting = meetingByLegacyId.get(decision.meetingId);
    if (decision.evidenceQuote && (!meeting || !verifyExactSourceQuote(decision.evidenceQuote, meeting.transcript || ''))) {
      return res.status(400).json({ error: 'An imported decision quote does not match its saved transcript. Export retained; import was not applied.' });
    }
  }

  const { data, error } = await getSupabaseAdmin().rpc('import_legacy_workspace', {
    p_user_id: req.user.id,
    p_import_id: body.import_id,
    p_workspace: workspace,
  });
  if (error) return databaseFailure(res, 'legacy-workspace-import', error);
  return res.json({ data });
}));

// Gemini analysis remains explicitly review-before-save and now requires a valid user session.
app.post('/api/analyze-meeting', ...authenticated(async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object.' });
    }

    const { meeting_title, meeting_date, transcript } = body;

    if (typeof meeting_title !== 'string' || !meeting_title.trim()) {
      return res.status(400).json({ error: 'Meeting title is required.' });
    }
    if (meeting_title.trim().length > 200) {
      return res.status(400).json({ error: 'Meeting title must be 200 characters or fewer.' });
    }

    if (typeof meeting_date !== 'string' || !isValidIsoDate(meeting_date)) {
      return res
        .status(400)
        .json({ error: 'Meeting date must be a valid date in YYYY-MM-DD format.' });
    }

    if (typeof transcript !== 'string' || !transcript.trim()) {
      return res.status(400).json({ error: 'Meeting transcript is required.' });
    }

    if (transcript.length > MAX_TRANSCRIPT_LENGTH) {
      return res.status(413).json({
        error: `Meeting transcript exceeds the ${MAX_TRANSCRIPT_LENGTH.toLocaleString()}-character limit.`,
      });
    }

    const result = await analyzeMeetingWithGemini({
      meeting_title: meeting_title.trim(),
      meeting_date: meeting_date.trim(),
      transcript,
    });

    return res.status(200).json(result);
  } catch (err) {
    const rawStatus = Number(err?.statusCode || err?.status || 0);
    let safeMessage = redactSecrets(err?.message || 'Unable to analyze meeting.');

    // Unwrap nested JSON error bodies from @google/genai
    try {
      const parsedErr = JSON.parse(safeMessage);
      if (parsedErr?.error?.message) {
        safeMessage = redactSecrets(parsedErr.error.message);
      }
    } catch {
      // keep message as-is
    }

    if (rawStatus === 429 || /429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(safeMessage)) {
      return res.status(429).json({
        error: 'The AI service is temporarily busy (rate limit reached). Please wait a moment and try again.',
      });
    }

    if (/API_KEY_INVALID|invalid api key|PERMISSION_DENIED|401|403/i.test(safeMessage)) {
      console.error('[analyze-meeting] authentication error');
      return res.status(502).json({
        error: 'The AI service rejected the server API credentials. Verify GEMINI_API_KEY in server/.env.',
      });
    }

    if (rawStatus === 503) {
      return res.status(503).json({ error: safeMessage });
    }

    if (rawStatus === 502) {
      console.error('[analyze-meeting] invalid model output:', safeMessage.slice(0, 180));
      return res.status(502).json({ error: safeMessage });
    }

    console.error('[analyze-meeting] upstream failure:', rawStatus || 502, safeMessage.slice(0, 180));
    return res.status(502).json({
      error: 'Could not complete AI analysis right now. Please try again shortly.',
    });
  }
}, [limitGeminiAnalysis]));

app.use((err, req, res, next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload is too large.' });
  }
  if (err?.message === 'Origin not allowed by CORS') {
    return res.status(403).json({ error: 'CORS origin denied.' });
  }
  if (res.headersSent) return next(err);
  console.error('[api] Unhandled request error', err?.code || err?.name || 'unknown');
  return res.status(500).json({ error: 'The request could not be completed.' });
});

const server = app.listen(PORT, (err) => {
  if (err) {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `Port ${PORT} is already in use. Stop the existing process or update PORT in server/.env.`
      );
    } else {
      console.error('Failed to start server:', redactSecrets(err.message));
    }
    process.exit(1);
  }
  console.log(`DecisionTrace API server listening on http://localhost:${PORT}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `Port ${PORT} is already in use. Stop the existing process or update PORT in server/.env.`
    );
  } else {
    console.error('Server error:', redactSecrets(err.message));
  }
  process.exit(1);
});
