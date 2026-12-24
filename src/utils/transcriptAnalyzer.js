/**
 * Deterministic client-side transcript analyzer.
 * Parses speaker turns, timestamps, decision cues, rationale, alternatives, and action items
 * directly from the user's supplied transcript without fabricating quotes.
 */

const LINE_PATTERN = /^(?:\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*)?(?:([A-Z][a-zA-Z0-9 .'-]{1,36}):\s*)?(.+)$/;

const DECISION_CUES = /\b(decided|agreed|approved|let's go with|we are choosing|we chose|we will use|switch to|defer|ruled out|mandatory|final decision|adopt)\b/i;
const REASON_CUES = /\b(because|since|so that|helps|cuts|avoids|reduces|gives us|improves|handles|predictable|protects|prevents|hesitate)\b/i;
const ALT_CUES = /\b(instead of|alternative|considered|ruled out|rejected|previously planned|rather than|versus|vs\.?)\b/i;
const ACTION_CUES = /\b(action item|i'll|i will|we should|will handle|will draft|will update|will provision|will implement|will add|will finalize|by\s+(?:monday|tuesday|wednesday|thursday|friday|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}\/\d{1,2}))\b/i;

function parseLines(transcript) {
  return transcript
    .split(/\r?\n/)
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((line, index) => {
      const match = line.match(LINE_PATTERN);
      if (!match) {
        return { index, timestamp: null, speaker: 'Unknown speaker', text: line };
      }
      return {
        index,
        timestamp: match[1] || null,
        speaker: match[2] ? match[2].trim() : null,
        text: match[3].trim(),
      };
    });
}

function summarizeTitle(text) {
  const cleaned = text
    .replace(/^(agreed|decided|approved|okay|yes|sounds good)[,.\s—-]+/i, '')
    .replace(/^we(?:'re| are)?\s+/i, '')
    .trim();
  const firstClause = cleaned.split(/[.!?]/)[0].trim();
  const clipped = firstClause.length > 74 ? `${firstClause.slice(0, 71).trim()}...` : firstClause;
  return clipped.charAt(0).toUpperCase() + clipped.slice(1);
}

function extractDueDate(text, fallbackDate) {
  const monthMatch = text.match(
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})\b/i
  );
  if (monthMatch) {
    const months = {
      jan: '01',
      feb: '02',
      mar: '03',
      apr: '04',
      may: '05',
      jun: '06',
      jul: '07',
      aug: '08',
      sep: '09',
      oct: '10',
      nov: '11',
      dec: '12',
    };
    const year = fallbackDate ? fallbackDate.slice(0, 4) : String(new Date().getFullYear());
    const mm = months[monthMatch[1].slice(0, 3).toLowerCase()];
    const dd = monthMatch[2].padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  }
  return fallbackDate || new Date().toISOString().slice(0, 10);
}

export function analyzeTranscript({ title, date, participants = [], transcript = '' }) {
  const entries = parseLines(transcript);
  const decisions = [];
  const actions = [];

  const reasonLines = entries.filter((e) => REASON_CUES.test(e.text));
  const altLines = entries.filter((e) => ALT_CUES.test(e.text));

  entries.forEach((entry) => {
    if (DECISION_CUES.test(entry.text) && entry.text.length > 18) {
      const nearbyReason =
        reasonLines.find((r) => r.index === entry.index) ||
        reasonLines.find((r) => Math.abs(r.index - entry.index) <= 2);
      const relatedAlt = altLines.filter((a) => Math.abs(a.index - entry.index) <= 4);

      decisions.push({
        id: `draft-dec-${Date.now()}-${decisions.length}`,
        title: summarizeTitle(entry.text),
        summary: entry.text,
        reasoning: nearbyReason
          ? nearbyReason.text
          : 'No explicit rationale detected in nearby lines — edit to add context.',
        alternatives: relatedAlt.map((a) => a.text).slice(0, 2),
        evidenceQuote: entry.text,
        evidenceSpeaker: entry.speaker || participants[0] || 'Participant',
        evidenceTimestamp: entry.timestamp,
        owner: entry.speaker || participants[0] || 'Unassigned',
        approvedBy: /approved/i.test(entry.text)
          ? entry.speaker || participants[0] || 'Confirmed in meeting'
          : 'Pending review',
        status: /approved/i.test(entry.text) ? 'Approved' : 'Proposed',
        confidence: nearbyReason ? 'High' : 'Medium',
      });
    }

    if (ACTION_CUES.test(entry.text) && !/^yes\b/i.test(entry.text)) {
      const taskText = entry.text
        .replace(/^(action item(?: for me)?[:\s-]*)/i, '')
        .replace(/^i(?:'ll| will)\s+/i, '')
        .trim();
      actions.push({
        id: `draft-act-${Date.now()}-${actions.length}`,
        title: taskText.charAt(0).toUpperCase() + taskText.slice(1),
        owner: entry.speaker || participants[0] || 'Unassigned',
        dueDate: extractDueDate(entry.text, date),
        status: 'To do',
      });
    }
  });

  if (decisions.length === 0 && entries.length > 0) {
    const fallback = entries[entries.length - 1];
    decisions.push({
      id: `draft-dec-${Date.now()}-0`,
      title: `Review notes from ${title || 'meeting'}`,
      summary: 'No explicit decision phrase was detected. Edit this draft or remove it before saving.',
      reasoning: 'The reasoning behind this decision was not recorded.',
      alternatives: [],
      evidenceQuote: fallback.text,
      evidenceSpeaker: fallback.speaker || participants[0] || 'Participant',
      evidenceTimestamp: fallback.timestamp,
      owner: participants[0] || 'Unassigned',
      approvedBy: 'Pending review',
      status: 'Proposed',
      confidence: 'Low',
    });
  }

  return {
    decisions: decisions.slice(0, 6),
    actions: actions.slice(0, 8),
    analyzedLineCount: entries.length,
    analyzerMode: 'Local deterministic transcript parser',
  };
}
