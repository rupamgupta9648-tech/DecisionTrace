import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  SAMPLE_WORKSPACE_NAME,
  SAMPLE_MEETINGS,
  SAMPLE_DECISIONS,
  SAMPLE_ACTIONS,
  SAMPLE_TIMELINE,
} from '../data/sampleData';

const WorkspaceContext = createContext(null);
const STORE_KEY = 'dt_workspace_v1';

function createInitialState() {
  return {
    workspaceName: SAMPLE_WORKSPACE_NAME,
    hasSampleData: true,
    meetings: SAMPLE_MEETINGS,
    decisions: SAMPLE_DECISIONS,
    actions: SAMPLE_ACTIONS,
    timeline: SAMPLE_TIMELINE,
    preferences: {
      requireReviewBeforeSave: true,
      showConfidenceLabels: true,
      compactLists: false,
    },
  };
}

function loadWorkspace() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.meetings) && Array.isArray(parsed.decisions)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted cache
  }
  return createInitialState();
}

export function WorkspaceProvider({ children }) {
  const [state, setState] = useState(() => loadWorkspace());

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const addMeetingWithAnalysis = useCallback(
    ({ title, date, participants, transcript, summary = '', decisions = [], actions = [] }) => {
      const meetingId = `mtg-${Date.now()}`;
      const newMeeting = {
        id: meetingId,
        title: title.trim(),
        date: date || new Date().toISOString().slice(0, 10),
        duration: `${Math.max(12, Math.round(transcript.split(/\s+/).length / 110))} min est.`,
        participants: participants.filter(Boolean),
        status: 'Reviewed',
        summary:
          summary?.trim() ||
          decisions[0]?.summary ||
          `Transcript captured (${transcript.split(/\r?\n/).filter(Boolean).length} lines).`,
        transcript,
        isSample: false,
      };

      const savedDecisions = decisions.map((d, idx) => ({
        id: `dec-${Date.now()}-${idx}`,
        title: d.title.trim(),
        summary: d.summary?.trim() || d.title.trim(),
        reasoning: d.reasoning?.trim() || 'The reasoning behind this decision was not recorded.',
        alternatives: (d.alternatives || []).filter((a) => a && a.trim()),
        evidenceQuote: d.evidenceQuote?.trim() || '',
        evidenceSpeaker: d.evidenceSpeaker?.trim() || null,
        evidenceTimestamp: d.evidenceTimestamp?.trim() || null,
        supportingQuotes: d.supportingQuotes || [],
        meetingId,
        meetingTitle: newMeeting.title,
        date: newMeeting.date,
        owner: d.owner?.trim() || 'Unassigned',
        approvedBy: d.approvedBy?.trim() || 'Pending confirmation',
        deadline: d.deadline?.trim() || null,
        relatedTaskId: null,
        status: d.status || 'Proposed',
        confidence: d.confidence || 'Medium',
        sourceType: d.evidenceQuote?.trim() ? 'explicit' : 'inferred',
        versions: [
          {
            version: 'v1.0',
            date: newMeeting.date,
            author: d.owner?.trim() || participants[0] || 'Workspace Member',
            note: `Recorded after human review of "${newMeeting.title}".`,
            status: d.status || 'Approved',
          },
        ],
        isSample: false,
      }));

      const savedActions = actions.map((a, idx) => ({
        id: `act-${Date.now()}-${idx}`,
        title: a.title.trim(),
        owner: a.owner?.trim() || participants[0] || 'Unassigned',
        meetingId,
        meetingTitle: newMeeting.title,
        decisionId: savedDecisions[0]?.id || null,
        dueDate: a.dueDate || newMeeting.date,
        status: a.status || 'To do',
        isSample: false,
      }));

      const newTimelineEvents = savedDecisions.map((d, idx) => ({
        id: `tl-${Date.now()}-${idx}`,
        type: d.status === 'Approved' ? 'approved' : 'created',
        date: d.date,
        title:
          d.status === 'Approved'
            ? `Decision approved: ${d.title}`
            : `Decision created: ${d.title}`,
        description: `Reviewed and saved from "${newMeeting.title}".`,
        decisionId: d.id,
        actor: d.owner,
        isSample: false,
      }));

      setState((prev) => ({
        ...prev,
        meetings: [newMeeting, ...prev.meetings],
        decisions: [...savedDecisions, ...prev.decisions],
        actions: [...savedActions, ...prev.actions],
        timeline: [...newTimelineEvents, ...prev.timeline],
      }));

      return { meeting: newMeeting, decisions: savedDecisions, actions: savedActions };
    },
    []
  );

  const updateDecisionStatus = useCallback((decisionId, nextStatus, actor = 'You') => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const target = prev.decisions.find((d) => d.id === decisionId);
      if (!target || target.status === nextStatus) return prev;

      const nextVersionNum = (target.versions?.length || 1) + 1;
      const updatedDecisions = prev.decisions.map((d) =>
        d.id === decisionId
          ? {
              ...d,
              status: nextStatus,
              versions: [
                ...(d.versions || []),
                {
                  version: `v${nextVersionNum}.0`,
                  date: today,
                  author: actor,
                  note: `Status updated from ${d.status} to ${nextStatus}.`,
                  status: nextStatus,
                },
              ],
            }
          : d
      );

      const typeMap = {
        Approved: 'approved',
        Revised: 'revised',
        Superseded: 'superseded',
        Proposed: 'created',
      };

      const newEvent = {
        id: `tl-${Date.now()}`,
        type: typeMap[nextStatus] || 'revised',
        date: today,
        title: `Decision ${nextStatus.toLowerCase()}: ${target.title}`,
        description: `Updated from ${target.status} to ${nextStatus}.`,
        decisionId,
        actor,
        isSample: false,
      };

      return {
        ...prev,
        decisions: updatedDecisions,
        timeline: [newEvent, ...prev.timeline],
      };
    });
  }, []);

  const updateAction = useCallback((actionId, patch) => {
    setState((prev) => ({
      ...prev,
      actions: prev.actions.map((a) => (a.id === actionId ? { ...a, ...patch } : a)),
    }));
  }, []);

  const addAction = useCallback((action) => {
    const created = {
      id: `act-${Date.now()}`,
      title: action.title.trim(),
      owner: action.owner?.trim() || 'Unassigned',
      meetingId: action.meetingId || null,
      meetingTitle: action.meetingTitle || 'Manual entry',
      decisionId: action.decisionId || null,
      dueDate: action.dueDate || new Date().toISOString().slice(0, 10),
      status: action.status || 'To do',
      isSample: false,
    };
    setState((prev) => ({ ...prev, actions: [created, ...prev.actions] }));
    return created;
  }, []);

  const updateWorkspaceName = useCallback((name) => {
    setState((prev) => ({ ...prev, workspaceName: name.trim() || prev.workspaceName }));
  }, []);

  const updatePreferences = useCallback((patch) => {
    setState((prev) => ({ ...prev, preferences: { ...prev.preferences, ...patch } }));
  }, []);

  const loadSampleData = useCallback(() => {
    setState(createInitialState());
  }, []);

  const clearSampleData = useCallback(() => {
    setState((prev) => ({
      ...prev,
      hasSampleData: false,
      workspaceName: prev.workspaceName.replace(' (Sample)', ''),
      meetings: prev.meetings.filter((m) => !m.isSample),
      decisions: prev.decisions.filter((d) => !d.isSample),
      actions: prev.actions.filter((a) => !a.isSample),
      timeline: prev.timeline.filter((t) => !t.isSample),
    }));
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        ...state,
        addMeetingWithAnalysis,
        updateDecisionStatus,
        updateAction,
        addAction,
        updateWorkspaceName,
        updatePreferences,
        loadSampleData,
        clearSampleData,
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
