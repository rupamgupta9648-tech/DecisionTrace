/**
 * Honest evidence-backed query resolver for "Why We Decided".
 * Searches actual workspace decisions and transcripts; never fabricates quotes.
 */

const STOPWORDS = new Set([
  'why', 'did', 'we', 'the', 'a', 'an', 'is', 'are', 'was', 'were', 'to', 'of', 'in', 'on',
  'for', 'with', 'about', 'what', 'who', 'when', 'how', 'has', 'have', 'this', 'that', 'our',
  'decision', 'decisions', 'team', 'do', 'does', 'it', 'by', 'and', 'or', 'be', 'been',
]);

function tokenize(input) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

function scoreDecision(decision, tokens, rawQuery) {
  const haystack = [
    decision.title,
    decision.summary,
    decision.reasoning,
    ...(decision.alternatives || []),
    decision.evidenceQuote,
    decision.owner,
    decision.approvedBy,
    decision.meetingTitle,
    decision.status,
    ...(decision.versions || []).map((v) => v.note),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  let score = 0;
  for (const token of tokens) {
    if (decision.title.toLowerCase().includes(token)) score += 5;
    if ((decision.reasoning || '').toLowerCase().includes(token)) score += 3;
    if ((decision.evidenceQuote || '').toLowerCase().includes(token)) score += 3;
    if (haystack.includes(token)) score += 2;
  }

  // Intent boosts grounded in fields
  if (/alternative|other option|instead|consider/i.test(rawQuery) && decision.alternatives?.length) {
    score += 3;
  }
  if (/approv|who\s+signed|owner/i.test(rawQuery) && decision.approvedBy) {
    score += 3;
  }
  if (/chang|revis|supersed|history|update/i.test(rawQuery)) {
    if (decision.status === 'Revised' || decision.status === 'Superseded' || decision.versions?.length > 1) {
      score += 4;
    }
  }

  return score;
}

export function answerDecisionQuestion(question, decisions = [], meetings = []) {
  const raw = question.trim();
  if (!raw) return null;

  const tokens = tokenize(raw);
  const scored = decisions
    .map((d) => ({ decision: d, score: scoreDecision(d, tokens, raw) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return {
      found: false,
      question: raw,
      explanation: 'The reasoning behind this decision was not recorded.',
      sourceType: 'unknown',
      unknownNote:
        'No matching decision or transcript quote was found in this workspace. Try adding the meeting transcript or searching with different keywords.',
    };
  }

  const best = scored[0].decision;
  const meeting = meetings.find((m) => m.id === best.meetingId) || null;
  const qLower = raw.toLowerCase();

  const isAlternativeQuery = /alternative|other option|instead|consider/.test(qLower);
  const isApprovalQuery = /approv|who\s+decided|who\s+signed|owner/.test(qLower);
  const isChangeQuery = /chang|revis|supersed|still\s+valid|update/.test(qLower);

  let explanation = '';
  let sourceType = best.reasoning && !/not recorded/i.test(best.reasoning) ? 'inferred' : 'unknown';
  let unknownNote = null;

  if (isAlternativeQuery) {
    if (best.alternatives && best.alternatives.length > 0) {
      explanation = `For "${best.title}", the team evaluated the following alternatives before deciding: ${best.alternatives.join(' ')}`;
      sourceType = 'explicit';
    } else {
      explanation = 'The reasoning behind this decision was not recorded.';
      sourceType = 'unknown';
      unknownNote = `No alternatives were documented for "${best.title}".`;
    }
  } else if (isApprovalQuery) {
    explanation = `"${best.title}" is owned by ${best.owner || 'an unassigned member'}. Approval recorded as: ${best.approvedBy || 'Not recorded'}. Current status is ${best.status}.`;
    sourceType = best.approvedBy && best.approvedBy !== 'Pending confirmation' ? 'explicit' : 'inferred';
  } else if (isChangeQuery) {
    const versionCount = best.versions?.length || 1;
    if (best.status === 'Superseded') {
      explanation = `"${best.title}" was superseded. ${best.versions?.[best.versions.length - 1]?.note || ''}`;
      sourceType = 'explicit';
    } else if (best.status === 'Revised' || versionCount > 1) {
      const latest = best.versions?.[best.versions.length - 1];
      explanation = `Yes, "${best.title}" has ${versionCount} recorded versions. Latest update (${latest?.date || best.date}): ${latest?.note || best.summary}`;
      sourceType = 'explicit';
    } else {
      explanation = `No revisions have been recorded for "${best.title}". It remains at version v1.0 with status "${best.status}".`;
      sourceType = 'explicit';
    }
  } else {
    explanation = best.reasoning || best.summary || 'The reasoning behind this decision was not recorded.';
    if (/not recorded/i.test(explanation)) {
      sourceType = 'unknown';
    }
  }

  return {
    found: true,
    question: raw,
    explanation,
    sourceType,
    decision: best,
    evidenceQuote: best.evidenceQuote || null,
    evidenceSpeaker: best.evidenceSpeaker || null,
    evidenceTimestamp: best.evidenceTimestamp || null,
    meetingTitle: best.meetingTitle || meeting?.title || 'Unknown meeting',
    meetingId: best.meetingId || meeting?.id || null,
    meetingDate: best.date || meeting?.date || null,
    relatedDecisions: scored.slice(1, 3).map((s) => s.decision),
    unknownNote,
  };
}
