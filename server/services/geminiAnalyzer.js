import { GoogleGenAI, Type } from '@google/genai';

const VALID_STATUSES = new Set(['Active', 'Superseded', 'At Risk']);
const VALID_TASK_STATUSES = new Set(['Pending', 'In Progress', 'Completed']);
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    meeting_summary: {
      type: Type.STRING,
      description: 'Concise factual summary of the main discussion and outcome.',
    },
    decisions: {
      type: Type.ARRAY,
      description:
        'Only decisions genuinely agreed upon or explicitly finalized. Empty array if no decisions were made.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'Short, descriptive decision title.',
          },
          status: {
            type: Type.STRING,
            enum: ['Active', 'Superseded', 'At Risk'],
          },
          reasoning: {
            type: Type.STRING,
            nullable: true,
            description: 'Why the decision was made, only if stated in the transcript. Otherwise null.',
          },
          rejected_alternative: {
            type: Type.STRING,
            nullable: true,
            description:
              'An alternative explicitly considered and rejected, otherwise null.',
          },
          source_quote: {
            type: Type.STRING,
            nullable: true,
            description:
              'Exact substring copied character-for-character from the original transcript. Otherwise null.',
          },
          owner: {
            type: Type.STRING,
            nullable: true,
            description: 'Responsible person explicitly named in the transcript, otherwise null.',
          },
          deadline: {
            type: Type.STRING,
            nullable: true,
            description:
              'Date in YYYY-MM-DD format if clearly stated or unambiguously resolvable from meeting_date; otherwise null.',
          },
          action_items: {
            type: Type.ARRAY,
            description: 'Tasks associated with this decision. Empty array if none.',
            items: {
              type: Type.OBJECT,
              properties: {
                task: { type: Type.STRING },
                owner: { type: Type.STRING, nullable: true },
                due_date: {
                  type: Type.STRING,
                  nullable: true,
                  description: 'Date in YYYY-MM-DD format if clearly stated/resolvable; otherwise null.',
                },
                status: {
                  type: Type.STRING,
                  enum: ['Pending', 'In Progress', 'Completed'],
                },
              },
              required: ['task', 'owner', 'due_date', 'status'],
            },
          },
        },
        required: [
          'title',
          'status',
          'reasoning',
          'rejected_alternative',
          'source_quote',
          'owner',
          'deadline',
          'action_items',
        ],
      },
    },
  },
  required: ['meeting_summary', 'decisions'],
};

const SYSTEM_INSTRUCTION = `You are the DecisionTrace AI Meeting Analyzer.
Your task is to convert raw meeting transcripts into structured, strictly evidence-based decision records.

CRITICAL EVIDENCE & ACCURACY RULES:
1. Never invent a decision.
2. Do not treat suggestions, brainstorming, opinions, or unanswered questions as finalized decisions.
3. Distinguish discussion from actual agreement. Only extract decisions that were genuinely agreed upon or explicitly finalized.
4. Preserve the actual meaning of the conversation.
5. Every source_quote MUST be an exact, character-for-character substring of the original transcript. Do not paraphrase, fix grammar, or stitch together separate lines. If no exact supporting quote exists, return null.
6. Do not invent reasoning. If the transcript does not explain why a decision was made, return null.
7. Do not invent rejected_alternative. Only populate it if an alternative was explicitly considered and rejected; otherwise return null.
8. Do not invent owner or deadline values. Return null when unavailable.
9. Format deadline and due_date strictly as YYYY-MM-DD when a concrete date is stated or unambiguously resolvable from meeting_date; otherwise return null.
10. If no actual decisions were made in the transcript, return an empty decisions array ([]).
11. If the transcript is unclear or ambiguous, indicate uncertainty in meeting_summary rather than guessing.
12. Set decision status to "Active" for finalized decisions, "Superseded" only if the transcript explicitly replaces an older decision, or "At Risk" if the transcript explicitly flags unresolved blockers/risks jeopardizing the decision. Default action item status to "Pending" unless completed/in-progress is explicitly stated.`;

export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = value.trim().match(ISO_DATE_RE);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function cleanNullableString(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || /^(null|none|n\/a|unknown|not recorded|not specified)$/i.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function cleanNullableIsoDate(value) {
  const cleaned = cleanNullableString(value);
  if (!cleaned) return null;
  return isValidIsoDate(cleaned) ? cleaned : null;
}

/**
 * Ensures source_quote is an exact substring of the original transcript.
 * Returns null if the quote cannot be verified verbatim.
 */
export function verifyExactSourceQuote(quote, originalTranscript) {
  const cleaned = cleanNullableString(quote);
  if (!cleaned || typeof originalTranscript !== 'string') return null;

  if (originalTranscript.includes(cleaned)) {
    return cleaned;
  }

  // Strip accidental surrounding quotation marks added by the model
  const unwrapped = cleaned.replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim();
  if (unwrapped.length >= 6 && originalTranscript.includes(unwrapped)) {
    return unwrapped;
  }

  return null;
}

/**
 * Parses raw text returned by Gemini safely and validates the required structure.
 * Throws an error with statusCode 502 if invalid JSON or schema mismatch.
 */
export function parseAndValidateGeminiResponse(rawText, originalTranscript) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    const err = new Error('The AI service returned an empty response. Please try again.');
    err.statusCode = 502;
    throw err;
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const err = new Error('The AI service returned an unreadable response. Please retry the analysis.');
    err.statusCode = 502;
    throw err;
  }

  return validateAndNormalizeAnalysis(parsed, originalTranscript);
}

export function validateAndNormalizeAnalysis(raw, originalTranscript) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    const err = new Error('The AI service returned an invalid analysis format.');
    err.statusCode = 502;
    throw err;
  }

  if (!Array.isArray(raw.decisions)) {
    const err = new Error('The AI service response is missing a valid decisions list.');
    err.statusCode = 502;
    throw err;
  }

  const meeting_summary =
    cleanNullableString(raw.meeting_summary) ||
    'No clear summary could be extracted from the provided transcript.';

  const decisions = raw.decisions
    .filter((item) => item && typeof item === 'object' && cleanNullableString(item.title))
    .map((item) => {
      const status = VALID_STATUSES.has(item.status) ? item.status : 'Active';
      const rawActions = Array.isArray(item.action_items) ? item.action_items : [];

      const action_items = rawActions
        .filter((a) => a && typeof a === 'object' && cleanNullableString(a.task))
        .map((a) => ({
          task: cleanNullableString(a.task),
          owner: cleanNullableString(a.owner),
          due_date: cleanNullableIsoDate(a.due_date),
          status: VALID_TASK_STATUSES.has(a.status) ? a.status : 'Pending',
        }));

      return {
        title: cleanNullableString(item.title),
        status,
        reasoning: cleanNullableString(item.reasoning),
        rejected_alternative: cleanNullableString(item.rejected_alternative),
        source_quote: verifyExactSourceQuote(item.source_quote, originalTranscript),
        owner: cleanNullableString(item.owner),
        deadline: cleanNullableIsoDate(item.deadline),
        action_items,
      };
    });

  return {
    meeting_summary,
    decisions,
  };
}

export async function analyzeMeetingWithGemini({ meeting_title, meeting_date, transcript }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

  if (!apiKey || /your_.*_key|placeholder/i.test(apiKey)) {
    const err = new Error(
      'AI analysis is not configured yet. Ask the administrator to set GEMINI_API_KEY in server/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = [
    `Meeting Title: ${meeting_title}`,
    `Meeting Date: ${meeting_date}`,
    '',
    'Original Transcript (copy any source_quote verbatim from between the markers):',
    '<<<TRANSCRIPT_START>>>',
    transcript,
    '<<<TRANSCRIPT_END>>>',
  ].join('\n');

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA,
    },
  });

  return parseAndValidateGeminiResponse(response?.text, transcript);
}
