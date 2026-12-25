import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  SAMPLE_WORKSPACE_NAME,
  SAMPLE_MEETINGS,
  SAMPLE_DECISIONS,
  SAMPLE_ACTIONS,
  SAMPLE_TIMELINE,
} from '../data/sampleData';
import { apiRequest } from '../lib/api';
import { useAuth } from './AuthContext';

const WorkspaceContext = createContext(null);
const LEGACY_STORE_KEY = 'dt_workspace_v1';
const PREFERENCES_KEY = 'dt_workspace_preferences_v1';
const IMPORT_KEY = 'dt_legacy_import_id_v1';

const DEFAULT_PREFERENCES = {
  requireReviewBeforeSave: true,
  showConfidenceLabels: true,
  compactLists: false,
};

function readPreferences() {
  try {
    const stored = JSON.parse(localStorage.getItem(PREFERENCES_KEY) || 'null');
    return stored && typeof stored === 'object'
      ? { ...DEFAULT_PREFERENCES, ...stored }
      : DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function readLegacyWorkspace() {
  try {
    const workspace = JSON.parse(localStorage.getItem(LEGACY_STORE_KEY) || 'null');
    if (!workspace || !Array.isArray(workspace.meetings) || !Array.isArray(workspace.decisions)) {
      return null;
    }
    return workspace;
  } catch {
    return null;
  }
}

function emptyWorkspace(preferences = readPreferences()) {
  return {
    workspaceName: 'My Workspace',
    hasSampleData: false,
    meetings: [],
    decisions: [],
    actions: [],
    timeline: [],
    preferences,
  };
}

function sampleWorkspace(preferences = readPreferences()) {
  return {
    workspaceName: SAMPLE_WORKSPACE_NAME,
    hasSampleData: true,
    meetings: SAMPLE_MEETINGS,
    decisions: SAMPLE_DECISIONS,
    actions: SAMPLE_ACTIONS,
    timeline: SAMPLE_TIMELINE,
    preferences,
  };
}

function makeSampleMeeting({ title, date, participants, transcript, summary, decisions, actions }) {
  const meetingId = `mtg-${crypto.randomUUID()}`;
  const meeting = {
    id: meetingId,
    title: title.trim(),
    date,
    duration: '',
    participants: participants.filter(Boolean),
    status: 'Reviewed',
    summary: summary?.trim() || '',
    transcript,
    isSample: false,
  };
  const savedDecisions = decisions.map((decision, index) => ({
    ...decision,
    id: `dec-${meetingId}-${index}`,
    meetingId,
    meetingTitle: meeting.title,
    date: meeting.date,
    versions: [{
      version: 'v1.0',
      date: meeting.date,
      author: decision.owner || 'Workspace Member',
      note: `Recorded after review of "${meeting.title}".`,
      status: decision.status,
    }],
    isSample: false,
  }));
  const savedActions = actions.map((action, index) => ({
    ...action,
    id: `act-${meetingId}-${index}`,
    meetingId,
    meetingTitle: meeting.title,
    decisionId: savedDecisions[action.decisionIndex || 0]?.id || null,
    isSample: false,
  }));
  const timeline = savedDecisions.map((decision, index) => ({
    id: `tl-${meetingId}-${index}`,
    type: decision.status === 'Approved' ? 'approved' : 'created',
    date: meeting.date,
    title: `Decision ${decision.status.toLowerCase()}: ${decision.title}`,
    description: `Reviewed and saved from "${meeting.title}".`,
    decisionId: decision.id,
    actor: decision.owner,
    isSample: false,
  }));
  return { meeting, decisions: savedDecisions, actions: savedActions, timeline };
}

export function WorkspaceProvider({ children }) {
  const { user, session, syncProfile } = useAuth();
  const [state, setState] = useState(() => emptyWorkspace());
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [legacyWorkspace] = useState(readLegacyWorkspace);
  const [lastImport, setLastImport] = useState(null);
  const preferencesRef = useRef(state.preferences);
  preferencesRef.current = state.preferences;

  const refresh = useCallback(async () => {
    const preferences = preferencesRef.current;
    if (user?.isDemo) {
      setState(sampleWorkspace(preferences));
      setError('');
      setLoading(false);
      setReady(true);
      return true;
    }
    if (!session?.access_token) {
      setState(emptyWorkspace(preferences));
      setError('');
      setLoading(false);
      setReady(true);
      return true;
    }

    setLoading(true);
    setError('');
    try {
      const { data } = await apiRequest('/api/workspace', { accessToken: session.access_token });
      setState({
        ...emptyWorkspace(preferences),
        ...data,
        workspaceName: data.profile?.workspace_name || 'My Workspace',
        hasSampleData: false,
        preferences,
      });
      syncProfile(data.profile);
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setLoading(false);
      setReady(true);
    }
  }, [session?.access_token, syncProfile, user?.isDemo]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const requireRefresh = async () => {
    if (!(await refresh())) throw new Error('The change was saved, but workspace data could not be refreshed.');
  };

  const addMeetingWithAnalysis = useCallback(async ({
    title,
    date,
    participants,
    transcript,
    summary = '',
    decisions = [],
    idempotencyKey,
  }) => {
    if (user?.isDemo) {
      const saved = makeSampleMeeting({
        title, date, participants, transcript, summary, decisions,
        actions: decisions.flatMap((decision, decisionIndex) =>
          (decision.action_items || []).map((action) => ({ ...action, decisionIndex }))
        ),
      });
      setState((previous) => ({
        ...previous,
        meetings: [saved.meeting, ...previous.meetings],
        decisions: [...saved.decisions, ...previous.decisions],
        actions: [...saved.actions, ...previous.actions],
        timeline: [...saved.timeline, ...previous.timeline],
      }));
      return saved;
    }
    if (!session?.access_token) throw new Error('Sign in with a DecisionTrace account to save analyzed meetings.');

    const { data } = await apiRequest('/api/meetings/reviewed', {
      method: 'POST',
      accessToken: session.access_token,
      body: JSON.stringify({
        idempotency_key: idempotencyKey,
        title,
        date,
        participants,
        transcript,
        summary,
        decisions,
      }),
    });
    await requireRefresh();
    return {
      meeting: { id: data.id, title, date, summary, transcript, participants },
      decisions: [],
      actions: [],
    };
  }, [session?.access_token, user?.isDemo, refresh]);

  const updateDecisionStatus = useCallback(async (decisionId, nextStatus, actor = 'You') => {
    if (user?.isDemo) {
      const today = new Date().toISOString().slice(0, 10);
      setState((previous) => {
        const target = previous.decisions.find((decision) => decision.id === decisionId);
        if (!target || target.status === nextStatus) return previous;
        const nextVersion = (target.versions?.length || 1) + 1;
        const type = {
          Approved: 'approved',
          Revised: 'revised',
          Superseded: 'superseded',
          Proposed: 'created',
        }[nextStatus] || 'revised';
        const updatedDecisions = previous.decisions.map((decision) =>
          decision.id === decisionId
            ? {
                ...decision,
                status: nextStatus,
                versions: [...(decision.versions || []), {
                  version: `v${nextVersion}.0`,
                  date: today,
                  author: actor,
                  note: `Status updated from ${decision.status} to ${nextStatus}.`,
                  status: nextStatus,
                }],
              }
            : decision
        );
        return {
          ...previous,
          decisions: updatedDecisions,
          timeline: [{
            id: `tl-${crypto.randomUUID()}`,
            type,
            date: today,
            title: `Decision ${nextStatus.toLowerCase()}: ${target.title}`,
            description: `Updated from ${target.status} to ${nextStatus}.`,
            decisionId,
            actor,
            isSample: false,
          }, ...previous.timeline],
        };
      });
      return;
    }
    if (!session?.access_token) throw new Error('Sign in before updating a decision.');
    await apiRequest(`/api/decisions/${encodeURIComponent(decisionId)}`, {
      method: 'PATCH',
      accessToken: session.access_token,
      body: JSON.stringify({ status: nextStatus }),
    });
    await requireRefresh();
  }, [session?.access_token, user?.isDemo, refresh]);

  const updateAction = useCallback(async (actionId, patch) => {
    if (user?.isDemo) {
      setState((previous) => ({
        ...previous,
        actions: previous.actions.map((action) => action.id === actionId ? { ...action, ...patch } : action),
      }));
      return;
    }
    if (!session?.access_token) throw new Error('Sign in before updating a task.');
    await apiRequest(`/api/tasks/${encodeURIComponent(actionId)}`, {
      method: 'PATCH',
      accessToken: session.access_token,
      body: JSON.stringify({
        ...patch,
        ...(patch.dueDate !== undefined ? { dueDate: patch.dueDate } : {}),
      }),
    });
    await requireRefresh();
  }, [session?.access_token, user?.isDemo, refresh]);

  const addAction = useCallback(async (action) => {
    if (user?.isDemo) {
      const created = {
        ...action,
        id: `act-${crypto.randomUUID()}`,
        title: action.title.trim(),
        owner: action.owner?.trim() || 'Unassigned',
        meetingId: action.meetingId || null,
        meetingTitle: action.meetingTitle || 'Manual entry',
        decisionId: action.decisionId || null,
        dueDate: action.dueDate || null,
        status: action.status || 'To do',
        isSample: false,
      };
      setState((previous) => ({ ...previous, actions: [created, ...previous.actions] }));
      return created;
    }
    if (!session?.access_token) throw new Error('Sign in before creating a task.');
    const { data } = await apiRequest('/api/tasks', {
      method: 'POST',
      accessToken: session.access_token,
      body: JSON.stringify({
        ...action,
        idempotency_key: action.idempotencyKey || crypto.randomUUID(),
      }),
    });
    await requireRefresh();
    return data;
  }, [session?.access_token, user?.isDemo, refresh]);

  const updateWorkspaceName = useCallback(async (name) => {
    const cleanedName = name.trim();
    if (!cleanedName) throw new Error('Workspace name is required.');
    if (user?.isDemo) {
      setState((previous) => ({ ...previous, workspaceName: cleanedName }));
      return;
    }
    if (!session?.access_token) throw new Error('Sign in before updating workspace settings.');
    const { data } = await apiRequest('/api/profile', {
      method: 'PATCH',
      accessToken: session.access_token,
      body: JSON.stringify({ workspaceName: cleanedName }),
    });
    setState((previous) => ({ ...previous, workspaceName: data.workspace_name }));
    syncProfile(data);
  }, [session?.access_token, syncProfile, user?.isDemo]);

  const updatePreferences = useCallback((patch) => {
    const preferences = { ...preferencesRef.current, ...patch };
    preferencesRef.current = preferences;
    setState((previous) => ({ ...previous, preferences }));
    try {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
    } catch {
      setError('Preferences could not be saved in this browser.');
    }
  }, []);

  const clearSampleData = useCallback(() => {
    if (!user?.isDemo) return;
    setState((previous) => ({
      ...previous,
      hasSampleData: false,
      workspaceName: previous.workspaceName.replace(' (Sample)', ''),
      meetings: previous.meetings.filter((meeting) => !meeting.isSample),
      decisions: previous.decisions.filter((decision) => !decision.isSample),
      actions: previous.actions.filter((action) => !action.isSample),
      timeline: previous.timeline.filter((event) => !event.isSample),
    }));
  }, [user?.isDemo]);

  const loadSampleData = useCallback(() => {
    if (user?.isDemo) setState(sampleWorkspace(state.preferences));
  }, [state.preferences, user?.isDemo]);

  const downloadLegacyBackup = useCallback(() => {
    if (!legacyWorkspace) throw new Error('No readable legacy workspace data was found in this browser.');
    const blob = new Blob([JSON.stringify(legacyWorkspace, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `decisiontrace-legacy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [legacyWorkspace]);

  const importLegacyData = useCallback(async () => {
    if (!legacyWorkspace) throw new Error('No readable legacy workspace data was found in this browser.');
    if (!session?.access_token || user?.isDemo) throw new Error('Sign in with a real account before importing records.');
    let importId = localStorage.getItem(IMPORT_KEY);
    if (!importId) {
      importId = crypto.randomUUID();
      localStorage.setItem(IMPORT_KEY, importId);
    }
    const { data } = await apiRequest('/api/import/legacy-workspace', {
      method: 'POST',
      accessToken: session.access_token,
      body: JSON.stringify({ import_id: importId, workspace: legacyWorkspace }),
    });
    setLastImport(data);
    await requireRefresh();
    return data;
  }, [legacyWorkspace, session?.access_token, user?.isDemo, refresh]);

  return (
    <WorkspaceContext.Provider
      value={{
        ...state,
        loading,
        ready,
        error,
        hasLegacyData: Boolean(legacyWorkspace),
        lastImport,
        refresh,
        addMeetingWithAnalysis,
        updateDecisionStatus,
        updateAction,
        addAction,
        updateWorkspaceName,
        updatePreferences,
        loadSampleData,
        clearSampleData,
        downloadLegacyBackup,
        importLegacyData,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
