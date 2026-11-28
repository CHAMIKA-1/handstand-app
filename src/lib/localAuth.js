/**
 * LocalStorage Authentication Service
 * Seamless fallback when Supabase is not configured or unreachable.
 */

const USERS_KEY = 'handstand_local_auth_users';
const SESSION_KEY = 'handstand_local_auth_session';

const memoryStore = new Map();

function getStorage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return {
    getItem: (key) => memoryStore.get(key) || null,
    setItem: (key, val) => memoryStore.set(key, String(val)),
    removeItem: (key) => memoryStore.delete(key),
  };
}

export function isNetworkError(err) {
  if (!err) return false;
  const msg = (err.message || '').toLowerCase();
  const name = (err.name || '').toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network error') ||
    msg.includes('fetch failed') ||
    msg.includes('load failed') ||
    msg.includes('connection refused') ||
    msg.includes('enotfound') ||
    name.includes('typeerror') ||
    err.status === 0 ||
    err.status === 502 ||
    err.status === 503 ||
    err.status === 504
  );
}

function loadUsers() {
  try {
    const raw = getStorage().getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveUsers(users) {
  try {
    getStorage().setItem(USERS_KEY, JSON.stringify(users));
  } catch (err) {
    console.warn('Failed to save local users to storage:', err);
  }
}

export function localGetSession() {
  try {
    const raw = getStorage().getItem(SESSION_KEY);
    if (!raw) return { session: null, user: null };
    const session = JSON.parse(raw);
    return { session, user: session?.user || null };
  } catch {
    return { session: null, user: null };
  }
}

export function localSignUp({ email, password, fullName }) {
  const normEmail = String(email || '').trim().toLowerCase();
  if (!normEmail) throw new Error('Email address is required.');
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const users = loadUsers();
  let user = users[normEmail];

  if (!user) {
    user = {
      id: 'local_user_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
      email: normEmail,
      password,
      user_metadata: {
        full_name: fullName || normEmail.split('@')[0],
      },
      created_at: new Date().toISOString(),
    };
    users[normEmail] = user;
    saveUsers(users);
  }

  const session = {
    access_token: 'local_token_' + Date.now(),
    token_type: 'bearer',
    user: {
      id: user.id,
      email: user.email,
      user_metadata: user.user_metadata,
      created_at: user.created_at,
    },
  };

  getStorage().setItem(SESSION_KEY, JSON.stringify(session));
  return { user: session.user, session };
}

export function localSignIn({ email, password }) {
  const normEmail = String(email || '').trim().toLowerCase();
  if (!normEmail) throw new Error('Email address is required.');

  const users = loadUsers();
  const user = users[normEmail];

  // If user registered locally, verify credentials
  if (user) {
    if (user.password && user.password !== password) {
      throw new Error('Invalid email or password.');
    }
  }

  // If signing in for first time in local mode, create auto-user
  const activeUser = user || {
    id: 'local_user_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
    email: normEmail,
    password,
    user_metadata: {
      full_name: normEmail.split('@')[0],
    },
    created_at: new Date().toISOString(),
  };

  if (!user) {
    users[normEmail] = activeUser;
    saveUsers(users);
  }

  const session = {
    access_token: 'local_token_' + Date.now(),
    token_type: 'bearer',
    user: {
      id: activeUser.id,
      email: activeUser.email,
      user_metadata: activeUser.user_metadata,
      created_at: activeUser.created_at,
    },
  };

  getStorage().setItem(SESSION_KEY, JSON.stringify(session));
  return { user: session.user, session };
}

export function localSignOut() {
  getStorage().removeItem(SESSION_KEY);
}

export function localResetPassword() {
  return { message: 'Password recovery simulated in local storage mode.' };
}

export function localUpdatePassword(newPassword) {
  const { user } = localGetSession();
  if (!user?.email) throw new Error('No active local user to update.');
  const users = loadUsers();
  if (users[user.email]) {
    users[user.email].password = newPassword;
    saveUsers(users);
  }
  return { message: 'Password updated successfully in local storage.' };
}
