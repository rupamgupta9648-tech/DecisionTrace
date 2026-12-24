import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

const AuthContext = createContext(null);

const USERS_KEY = 'dt_local_users_v1';
const SESSION_KEY = 'dt_local_session_v1';

async function hashPassword(password) {
  const data = new TextEncoder().encode(`decisiontrace-local-salt:${password}`);
  if (window.crypto?.subtle) {
    const buf = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `fallback:${btoa(password)}`;
}

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function readSession() {
  try {
    const fromLocal = localStorage.getItem(SESSION_KEY);
    if (fromLocal) return JSON.parse(fromLocal);
    const fromSession = sessionStorage.getItem(SESSION_KEY);
    if (fromSession) return JSON.parse(fromSession);
  } catch {
    return null;
  }
  return null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readSession());

  useEffect(() => {
    if (!user) {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    }
  }, [user]);

  const persistSession = (sessionUser, remember = true) => {
    setUser(sessionUser);
    const serialized = JSON.stringify(sessionUser);
    if (remember) {
      localStorage.setItem(SESSION_KEY, serialized);
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, serialized);
      localStorage.removeItem(SESSION_KEY);
    }
  };

  const signup = useCallback(async ({ name, email, password }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const users = readUsers();
    if (users.some((u) => u.email === normalizedEmail)) {
      return { ok: false, error: 'An account with this email already exists in this browser.' };
    }
    const passwordHash = await hashPassword(password);
    const newUser = {
      id: `usr-${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'Product Lead',
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    writeUsers([...users, newUser]);
    const sessionUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      isDemo: false,
    };
    persistSession(sessionUser, true);
    return { ok: true, user: sessionUser };
  }, []);

  const login = useCallback(async ({ email, password, remember = true }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const users = readUsers();
    const found = users.find((u) => u.email === normalizedEmail);
    if (!found) {
      return {
        ok: false,
        error: 'No local account found for that email. Create an account or open the sample workspace.',
      };
    }
    const hash = await hashPassword(password);
    if (found.passwordHash !== hash) {
      return { ok: false, error: 'Incorrect password. Please try again.' };
    }
    const sessionUser = {
      id: found.id,
      name: found.name,
      email: found.email,
      role: found.role || 'Product Lead',
      isDemo: false,
    };
    persistSession(sessionUser, remember);
    return { ok: true, user: sessionUser };
  }, []);

  const enterSampleWorkspace = useCallback(() => {
    const demoUser = {
      id: 'demo-user',
      name: 'Ananya Rao',
      email: 'ananya@northstar.example',
      role: 'Head of Product',
      isDemo: true,
    };
    persistSession(demoUser, true);
    return demoUser;
  }, []);

  const updateProfile = useCallback(
    ({ name, role }) => {
      if (!user) return;
      const next = { ...user, name: name.trim() || user.name, role: role?.trim() || user.role };
      persistSession(next, Boolean(localStorage.getItem(SESSION_KEY)));
      if (!user.isDemo) {
        const users = readUsers().map((u) =>
          u.id === user.id ? { ...u, name: next.name, role: next.role } : u
        );
        writeUsers(users);
      }
    },
    [user]
  );

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        signup,
        login,
        enterSampleWorkspace,
        updateProfile,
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
