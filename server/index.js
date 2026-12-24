import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { analyzeMeetingWithGemini, isValidIsoDate } from './services/geminiAnalyzer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Explicitly load environment variables from server/.env
dotenv.config({ path: path.resolve(__dirname, '.env'), quiet: true });

const app = express();
const PORT = Number(process.env.PORT) || 5001;
const MAX_TRANSCRIPT_LENGTH = 100000;

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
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
  res.json({ status: 'ok' });
});

// Phase 3: Gemini AI Meeting Analyzer
app.post('/api/analyze-meeting', async (req, res) => {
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
});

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
  return next(err);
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
