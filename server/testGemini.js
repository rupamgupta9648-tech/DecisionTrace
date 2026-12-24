import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Explicitly load environment variables from server/.env
const envPath = path.resolve(__dirname, '.env');
const envResult = dotenv.config({ path: envPath, quiet: true });

if (envResult.error) {
  console.error('ENV_LOAD_ERROR: Could not load server/.env');
  process.exit(1);
}

const rawKey = process.env.GEMINI_API_KEY?.trim() || '';
const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
const port = process.env.PORT?.trim() || 'not set';

const isPlaceholder =
  !rawKey || /your_.*_key|placeholder/i.test(rawKey);

console.log('--- DecisionTrace Gemini Connectivity Check ---');
console.log(`server/.env loaded: yes`);
console.log(`GEMINI_API_KEY configured: ${isPlaceholder ? 'no (empty or placeholder)' : 'yes (value hidden)'}`);
console.log(`GEMINI_MODEL: ${model}`);
console.log(`PORT: ${port}`);

if (isPlaceholder) {
  console.error('RESULT: NOT CONNECTED — Set a valid GEMINI_API_KEY in server/.env.');
  process.exit(1);
}

// Helper to redact the key if it somehow appears in any upstream error string
function redact(text) {
  return String(text || '').replaceAll(rawKey, '[REDACTED]');
}

const startedAt = Date.now();

try {
  const ai = new GoogleGenAI({ apiKey: rawKey });
  const response = await ai.models.generateContent({
    model,
    contents: 'Reply with exactly: OK',
    config: {
      temperature: 0,
      maxOutputTokens: 16,
    },
  });

  const latencyMs = Date.now() - startedAt;
  const reply = (response?.text || '').trim();

  if (!reply) {
    console.error(`RESULT: FAILED — Gemini responded with empty text (${latencyMs}ms).`);
    process.exit(1);
  }

  console.log(`HTTP/SDK ping: succeeded (${latencyMs}ms)`);
  console.log(`Model response: "${redact(reply.slice(0, 60))}"`);
  console.log('RESULT: CONNECTED — Gemini API is reachable and authenticating properly.');
} catch (err) {
  const latencyMs = Date.now() - startedAt;
  let message = String(err?.message || 'Unknown error');
  try {
    const parsed = JSON.parse(message);
    if (parsed?.error?.message) {
      message = parsed.error.message;
    }
  } catch {
    // keep plain message
  }
  console.error(`RESULT: NOT CONNECTED (${latencyMs}ms) — ${redact(message).slice(0, 300)}`);
  process.exit(1);
}
