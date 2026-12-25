const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = value.match(ISO_DATE_PATTERN);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  if (year < 1900 || year > 2100) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day;
}

export function isUuid(value) {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

export function cleanText(value, { max = 5000, optional = false } = {}) {
  if (optional && (value === undefined || value === null)) return '';
  if (typeof value !== 'string') return null;
  const cleaned = value.trim();
  if (!cleaned || cleaned.length > max) return null;
  return cleaned;
}

export function validateReviewedMeeting(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'Meeting data is invalid.';
  if (!cleanText(body.title, { max: 200 })) return 'Meeting title is required (200 characters max).';
  if (!isValidIsoDate(body.date)) return 'Meeting date must be a valid YYYY-MM-DD date.';
  if (!cleanText(body.transcript, { max: 100000 })) return 'Transcript is required (100,000 characters max).';
  if (body.summary !== undefined &&
      (typeof body.summary !== 'string' || body.summary.length > 10000)) {
    return 'Meeting summary is too long.';
  }
  if (!Array.isArray(body.decisions) || body.decisions.length > 100) return 'Decision list is invalid.';
  if (!Array.isArray(body.participants || [])) return 'Participants must be a list.';
  if ((body.participants || []).length > 100) return 'A meeting cannot have more than 100 participants.';
  if ((body.participants || []).some((name) => typeof name !== 'string' || name.length > 120)) {
    return 'Participants must be names of 120 characters or fewer.';
  }

  let taskCount = 0;
  for (const decision of body.decisions) {
    if (!decision || !cleanText(decision.title, { max: 300 })) return 'Each decision needs a title.';
    if (decision.summary !== undefined &&
        (typeof decision.summary !== 'string' || decision.summary.length > 10000)) {
      return 'Decision summaries must be text of 10,000 characters or fewer.';
    }
    if (decision.reasoning !== undefined &&
        (typeof decision.reasoning !== 'string' || decision.reasoning.length > 10000)) {
      return 'Decision reasoning must be text of 10,000 characters or fewer.';
    }
    if (decision.owner !== undefined &&
        (typeof decision.owner !== 'string' || decision.owner.length > 120)) {
      return 'Decision owners must be names of 120 characters or fewer.';
    }
    if (!Array.isArray(decision.alternatives || [])) return 'Decision alternatives must be a list.';
    if (!Array.isArray(decision.action_items || [])) return 'Decision tasks must be a list.';
    if ((decision.action_items || []).length > 100) return 'A decision cannot contain more than 100 tasks.';
    taskCount += (decision.action_items || []).length;
    if (taskCount > 1000) return 'A reviewed meeting cannot contain more than 1,000 tasks.';
    if (decision.status !== undefined &&
        !['Proposed', 'Approved', 'Revised', 'Superseded'].includes(decision.status)) {
      return 'Decision status is invalid.';
    }
    if (decision.source_quote !== undefined && decision.source_quote !== null &&
        (typeof decision.source_quote !== 'string' || decision.source_quote.length > 100000)) {
      return 'Decision source quotes must be text.';
    }
    if (decision.confidence !== undefined && !['High', 'Medium', 'Low'].includes(decision.confidence)) {
      return 'Decision confidence is invalid.';
    }
    if (decision.source_type !== undefined &&
        !['explicit', 'inferred', 'unknown'].includes(decision.source_type)) {
      return 'Decision source type is invalid.';
    }
    if (decision.source_speaker !== undefined && decision.source_speaker !== null &&
        (typeof decision.source_speaker !== 'string' || decision.source_speaker.length > 120)) {
      return 'Decision speaker must be text of 120 characters or fewer.';
    }
    if (decision.source_timestamp !== undefined && decision.source_timestamp !== null &&
        (typeof decision.source_timestamp !== 'string' || decision.source_timestamp.length > 80)) {
      return 'Decision timestamp must be text of 80 characters or fewer.';
    }
    if (decision.supporting_quotes !== undefined &&
        (!Array.isArray(decision.supporting_quotes) ||
          decision.supporting_quotes.some((quote) =>
            !quote || typeof quote !== 'object' || Array.isArray(quote) ||
            typeof quote.text !== 'string' || quote.text.length > 10000
          ))) {
      return 'Supporting evidence must be a list of text quotations.';
    }
    if ((decision.alternatives || []).some((alternative) =>
      typeof alternative !== 'string' || alternative.length > 2000
    )) return 'Decision alternatives must be text of 2,000 characters or fewer.';
    for (const action of decision.action_items || []) {
      if (!action || !cleanText(action.title, { max: 500 })) return 'Each task needs a title.';
      if (action.owner !== undefined &&
          (typeof action.owner !== 'string' || action.owner.length > 120)) {
        return 'Task owners must be names of 120 characters or fewer.';
      }
      if (action.due_date && !isValidIsoDate(action.due_date)) return 'Task due dates must be valid dates.';
      if (action.status !== undefined &&
          !['To do', 'In progress', 'Completed'].includes(action.status)) {
        return 'Task status is invalid.';
      }
    }
    if (decision.deadline && !isValidIsoDate(decision.deadline)) return 'Decision deadlines must be valid dates.';
  }
  return null;
}

export function validateLegacyWorkspace(workspace) {
  if (!workspace || typeof workspace !== 'object' || Array.isArray(workspace)) {
    return 'Legacy workspace data is invalid.';
  }
  const arrays = ['meetings', 'decisions', 'actions', 'timeline'];
  if (arrays.some((key) => workspace[key] !== undefined && !Array.isArray(workspace[key]))) {
    return 'Legacy workspace collections must be lists.';
  }
  if (arrays.some((key) => (workspace[key] || []).some((record) =>
    !record || typeof record !== 'object' || Array.isArray(record)
  ))) return 'Legacy workspace records must be objects.';
  if ((workspace.meetings || []).length > 2000 ||
      (workspace.decisions || []).length > 5000 ||
      (workspace.actions || []).length > 10000 ||
      (workspace.timeline || []).length > 20000) {
    return 'Legacy workspace contains too many records to import safely.';
  }
  for (const meeting of workspace.meetings || []) {
    if (typeof meeting.id !== 'string' || !meeting.id || !cleanText(meeting.title, { max: 200 })) {
      return 'Each legacy meeting needs an ID and a title of 200 characters or fewer.';
    }
    if (meeting.date && !isValidIsoDate(meeting.date)) return 'Legacy meeting dates must be valid YYYY-MM-DD dates.';
    if (typeof meeting.transcript !== 'string' || meeting.transcript.length > 100000) {
      return 'Legacy transcripts must be text of 100,000 characters or fewer.';
    }
    if (typeof meeting.summary === 'string' && meeting.summary.length > 10000) {
      return 'Legacy meeting summaries must be 10,000 characters or fewer.';
    }
    if (meeting.participants !== undefined &&
        (!Array.isArray(meeting.participants) ||
          meeting.participants.some((name) => typeof name !== 'string' || name.length > 120))) {
      return 'Legacy meeting participants must be names of 120 characters or fewer.';
    }
  }
  for (const decision of workspace.decisions || []) {
    if (typeof decision.id !== 'string' || !decision.id ||
        typeof decision.meetingId !== 'string' || !decision.meetingId ||
        !cleanText(decision.title, { max: 300 })) {
      return 'Each legacy decision needs an ID, linked meeting, and title.';
    }
    if (decision.deadline && !isValidIsoDate(decision.deadline)) {
      return 'Legacy decision deadlines must be valid YYYY-MM-DD dates.';
    }
    if (decision.evidenceQuote !== undefined && decision.evidenceQuote !== null &&
        typeof decision.evidenceQuote !== 'string') {
      return 'Legacy decision evidence must be text.';
    }
    if (decision.supportingQuotes !== undefined && !Array.isArray(decision.supportingQuotes)) {
      return 'Legacy supporting evidence must be a list.';
    }
    if ((decision.supportingQuotes || []).some((quote) =>
      !quote || typeof quote !== 'object' || Array.isArray(quote) ||
      typeof quote.text !== 'string' || quote.text.length > 10000 ||
      (quote.speaker !== undefined && typeof quote.speaker !== 'string') ||
      (quote.timestamp !== undefined && typeof quote.timestamp !== 'string')
    )) return 'Legacy supporting evidence entries are invalid.';
    if (decision.versions !== undefined && !Array.isArray(decision.versions)) {
      return 'Legacy decision history must be a list.';
    }
    if ((decision.versions || []).some((version) =>
      !version || typeof version !== 'object' || Array.isArray(version) ||
      typeof version.note !== 'string' || version.note.length > 5000 ||
      (version.date !== undefined && !isValidIsoDate(version.date)) ||
      (version.author !== undefined && typeof version.author !== 'string') ||
      (version.status !== undefined && typeof version.status !== 'string')
    )) return 'Legacy decision history entries are invalid.';
    if (decision.alternatives !== undefined &&
        (!Array.isArray(decision.alternatives) ||
          decision.alternatives.some((item) => typeof item !== 'string' || item.length > 2000))) {
      return 'Legacy decision alternatives must be text of 2,000 characters or fewer.';
    }
  }
  for (const task of workspace.actions || []) {
    if (typeof task.id !== 'string' || !task.id || !cleanText(task.title, { max: 500 })) {
      return 'Each legacy task needs an ID and a title of 500 characters or fewer.';
    }
    for (const event of workspace.timeline || []) {
      if (typeof event.id !== 'string' || !event.id ||
          typeof event.decisionId !== 'string' || !event.decisionId ||
          !['created', 'approved', 'revised', 'superseded'].includes(event.type) ||
          !cleanText(event.title, { max: 500 })) {
        return 'Each legacy timeline event needs a supported type, ID, decision, and title.';
      }
      if (event.date && !isValidIsoDate(event.date)) return 'Legacy timeline dates must be valid dates.';
      if (typeof event.description === 'string' && event.description.length > 5000) {
        return 'Legacy timeline descriptions must be 5,000 characters or fewer.';
      }
    }
    if (task.dueDate && !isValidIsoDate(task.dueDate)) return 'Legacy task due dates must be valid dates.';
    if (typeof task.description === 'string' && task.description.length > 5000) {
      return 'Legacy task descriptions must be 5,000 characters or fewer.';
    }
  }
  if (JSON.stringify(workspace).length > 2_000_000) return 'Legacy workspace export exceeds 2 MB.';
  return null;
}
