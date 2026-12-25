import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { apiRequest } from '../lib/api';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

function mapAuthUser(authUser) {
  if (!authUser) return null;
  return {
    id: authUser.id,
    name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Member',
    email: authUser.email || '',
    role: authUser.user_metadata?.role || 'Member',
    isDemo: false,
  };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) console.error('Unable to restore the Supabase session.');
        setSession(data?.session || null);
        setUser(mapAuthUser(data?.session?.user));
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(mapAuthUser(nextSession?.user));
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signup = useCallback(async ({ name, email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase Auth is not configured. Follow the setup steps in README.md.' };
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { full_name: name.trim() } },
    });
    if (error) return { ok: false, error: error.message };
    if (!data.session) return { ok: true, user: null, requiresEmailConfirmation: true };
    setSession(data.session);
    setUser(mapAuthUser(data.user));
    return { ok: true, user: mapAuthUser(data.user), requiresEmailConfirmation: false };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase Auth is not configured. Follow the setup steps in README.md.' };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) return { ok: false, error: error.message };
    setSession(data.session);
    setUser(mapAuthUser(data.user));
    return { ok: true, user: mapAuthUser(data.user) };
  }, []);

  const enterSampleWorkspace = useCallback(() => {
    const demoUser = {
      id: 'demo-user',
      name: 'Ananya Rao',
      email: 'ananya@northstar.example',
      role: 'Head of Product',
      isDemo: true,
    };
    setSession(null);
    setUser(demoUser);
    return demoUser;
  }, []);

  const updateProfile = useCallback(async ({ name, role }) => {
    if (!user) throw new Error('Sign in before updating your profile.');
    if (user.isDemo) {
      const next = { ...user, name: name.trim() || user.name, role: role?.trim() || user.role };
      setUser(next);
      return next;
    }
    if (!session?.access_token) throw new Error('Your sign-in session has expired. Sign in again.');

    const { data } = await apiRequest('/api/profile', {
      method: 'PATCH',
      accessToken: session.access_token,
      body: JSON.stringify({ name, role }),
    });
    const next = {
      ...user,
      name: data.full_name,
      role: data.role,
      workspaceName: data.workspace_name,
    };
    setUser(next);
    return next;
  }, [session, user]);

  const syncProfile = useCallback((profile) => {
    if (!profile) return;
    setUser((current) => {
      if (!current || current.isDemo) return current;
      const name = profile.full_name || current.name;
      const role = profile.role || current.role;
      const workspaceName = profile.workspace_name || current.workspaceName;
      if (name === current.name && role === current.role && workspaceName === current.workspaceName) {
        return current;
      }
      return { ...current, name, role, workspaceName };
    });
  }, []);

  const logout = useCallback(async () => {
    if (user?.isDemo) {
      setUser(null);
      return { ok: true };
    }
    if (!supabase) {
      setUser(null);
      setSession(null);
      return { ok: true };
    }
    const { error } = await supabase.auth.signOut();
    if (error) return { ok: false, error: error.message };
    setUser(null);
    setSession(null);
    return { ok: true };
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isAuthenticated: Boolean(user?.isDemo || session?.user),
        signup,
        login,
        enterSampleWorkspace,
        updateProfile,
        syncProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
