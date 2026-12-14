import { computed, ref } from 'vue';
import { defineStore } from 'pinia';

const TOKEN_KEY = 'platform-token';
const REMEMBERED_USER_KEY = 'platform-remembered-user';
const PASSWORD_HASH_KEY = 'platform-password-hash';
const RESET_EMAIL = 'admin@opendata.com';

interface CurrentUser {
  id: string;
  username: string;
  name: string;
  role: 'admin';
  avatarUrl: string | null;
}

function readRememberedUsername() {
  try { return localStorage.getItem(REMEMBERED_USER_KEY) ?? ''; } catch { return ''; }
}
function readToken() {
  try { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
}

export const useAuthStore = defineStore('auth', () => {
  // Template session placeholder; replace credential checks with the identity provider before production use.
  const token = ref(readToken());
  const isAuthenticated = computed(() => Boolean(token.value));
  const currentUser = ref<CurrentUser | null>(token.value ? {
    id: 'u-admin', username: 'admin', name: '张三', role: 'admin', avatarUrl: null,
  } : null);
  const rememberedUsername = ref(readRememberedUsername());
  const resetCode = ref('');
  const resetCodeExpiresAt = ref(0);

  async function hashPassword(password: string) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  async function matchesPassword(password: string) {
    let storedHash = '';
    try { storedHash = localStorage.getItem(PASSWORD_HASH_KEY) ?? ''; } catch { /* Storage is unavailable. */ }
    return storedHash ? await hashPassword(password) === storedHash : password === 'admin';
  }

  async function changePassword(oldPassword: string, newPassword: string) {
    if (!isAuthenticated.value || !currentUser.value) throw new Error('No active session');
    if (!newPassword || newPassword === oldPassword) throw new Error('Invalid new password');
    const activeToken = token.value;
    if (!await matchesPassword(oldPassword)) return false;
    const nextHash = await hashPassword(newPassword);
    if (token.value !== activeToken) throw new Error('Session changed');
    localStorage.setItem(PASSWORD_HASH_KEY, nextHash);
    return true;
  }

  async function login(username: string, password: string, remember: boolean) {
    await new Promise((resolve) => window.setTimeout(resolve, 300));
    if (username.trim() !== 'admin' || !await matchesPassword(password)) throw new Error('Invalid credentials');
    token.value = `platform-token-${Date.now()}`;
    currentUser.value = { id: 'u-admin', username: 'admin', name: '张三', role: 'admin', avatarUrl: null };
    try {
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem(TOKEN_KEY, token.value);
      (remember ? sessionStorage : localStorage).removeItem(TOKEN_KEY);
      if (remember) {
        localStorage.setItem(REMEMBERED_USER_KEY, username.trim());
        rememberedUsername.value = username.trim();
      } else {
        localStorage.removeItem(REMEMBERED_USER_KEY);
        rememberedUsername.value = '';
      }
    } catch {
      // Keep the signed-in state for this tab if browser storage is unavailable.
    }
  }

  async function sendResetCode(email: string) {
    if (email.trim().toLowerCase() !== RESET_EMAIL) throw new Error('Email is not eligible for password recovery');
    resetCode.value = String(Math.floor(100000 + Math.random() * 900000));
    resetCodeExpiresAt.value = Date.now() + 5 * 60 * 1000;
    return resetCode.value;
  }

  async function resetPassword(email: string, code: string, password: string) {
    if (email.trim().toLowerCase() !== RESET_EMAIL || !resetCode.value || Date.now() >= resetCodeExpiresAt.value || code !== resetCode.value) {
      throw new Error('Password recovery code is invalid or expired');
    }
    const passwordHash = await hashPassword(password);
    try { localStorage.setItem(PASSWORD_HASH_KEY, passwordHash); } catch { throw new Error('Could not save the updated password'); }
    resetCode.value = '';
    resetCodeExpiresAt.value = 0;
  }

  function logout() {
    token.value = '';
    currentUser.value = null;
    try {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      // The in-memory session is still cleared when browser storage is unavailable.
    }
  }

  return { token, isAuthenticated, currentUser, rememberedUsername, login, logout, sendResetCode, resetPassword, changePassword };
});
