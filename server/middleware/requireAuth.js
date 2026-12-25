import { getSupabaseAdmin, isSupabaseConfigured } from '../services/supabaseAdmin.js';

export async function requireAuth(req, res, next) {
  const supabaseAdmin = getSupabaseAdmin();
  if (!isSupabaseConfigured() || !supabaseAdmin) {
    return res.status(503).json({ error: 'Authentication service is not configured.' });
  }

  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: 'A valid sign-in session is required.' });
  }

  const { data, error } = await supabaseAdmin.auth.getUser(match[1]);
  if (error?.status >= 500 || error?.name === 'AuthRetryableFetchError') {
    return res.status(503).json({ error: 'Authentication service is temporarily unavailable.' });
  }
  if (error || !data.user) {
    return res.status(401).json({ error: 'The sign-in session is invalid or expired.' });
  }

  req.user = data.user;
  next();
}
