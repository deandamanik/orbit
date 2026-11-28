/**
 * Autentikasi dan manajemen pengguna ORBIT terhadap backend FastAPI (JWT).
 */
import { authApi, usersApi } from './endpoints';
import { formatDate } from './format';

const SESSION_STORAGE_KEY = 'orbit_auth_session_v2';
const LEGACY_STORAGE_KEYS = ['orbit_mock_auth_session_v1', 'orbit_mock_auth_users_v1'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function getInitials(fullName = '') {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function getHomeRouteForRole(role) {
  return role === 'admin' ? '/admin/users' : '/';
}

export function toPublicUser(apiUser) {
  return {
    id: apiUser.id,
    fullName: apiUser.full_name,
    email: apiUser.email,
    role: apiUser.role,
    isActive: apiUser.is_active,
    createdAt: formatDate(apiUser.created_at),
    initials: getInitials(apiUser.full_name),
  };
}

export function readStoredSession() {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.accessToken || !parsed?.user?.role) return null;
    if (parsed.expiresAt && parsed.expiresAt <= Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredSession(session) {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Abaikan bila storage dibatasi browser.
  }
}

export function clearStoredSession() {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    LEGACY_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Abaikan bila storage dibatasi browser.
  }
}

function validateEmail(email) {
  const normalized = (email || '').trim().toLowerCase();
  if (!normalized || !EMAIL_PATTERN.test(normalized)) {
    throw new Error('Masukkan alamat email yang valid.');
  }
  return normalized;
}

export async function loginWithPassword({ email, password }) {
  const normalizedEmail = validateEmail(email);
  if (!password) throw new Error('Kata sandi wajib diisi.');

  const data = await authApi.login(normalizedEmail, password);
  return {
    accessToken: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
    user: toPublicUser(data.user),
  };
}

export async function registerAnalyst({ fullName, email, password }) {
  const trimmedName = (fullName || '').trim();
  if (trimmedName.length < 2) throw new Error('Masukkan nama lengkap minimal 2 karakter.');
  const normalizedEmail = validateEmail(email);
  if ((password || '').length < 8) {
    throw new Error('Kata sandi minimal terdiri dari 8 karakter.');
  }

  const created = await authApi.register({
    fullName: trimmedName,
    email: normalizedEmail,
    password,
  });
  return toPublicUser(created);
}

export async function fetchCurrentUser(signal) {
  return toPublicUser(await authApi.me(signal));
}

export async function fetchManagedUsers() {
  return (await usersApi.list()).map(toPublicUser);
}

export async function createManagedUser({ fullName, email, password, role, isActive }) {
  const trimmedName = (fullName || '').trim();
  if (trimmedName.length < 2) throw new Error('Nama lengkap minimal terdiri dari 2 karakter.');
  const normalizedEmail = validateEmail(email);
  if ((password || '').length < 8) throw new Error('Kata sandi awal minimal 8 karakter.');

  const createdRaw = await usersApi.create({
    fullName: trimmedName,
    email: normalizedEmail,
    password,
    role,
  });
  const createdUser = toPublicUser(createdRaw);

  if (isActive === false) {
    try {
      const patchedRaw = await usersApi.update(createdRaw.id, { is_active: false });
      return { user: toPublicUser(patchedRaw), partialWarning: '' };
    } catch (err) {
      return {
        user: createdUser,
        partialWarning: `Akun ${createdUser.email} berhasil dibuat, tetapi gagal dinonaktifkan: ${err.message}`,
      };
    }
  }

  return { user: createdUser, partialWarning: '' };
}

export async function updateManagedUser(original, { fullName, role, isActive, password }) {
  const patch = {};
  const trimmedName = (fullName || '').trim();
  if (trimmedName.length < 2) throw new Error('Nama lengkap minimal terdiri dari 2 karakter.');
  if (trimmedName !== original.fullName) patch.full_name = trimmedName;
  if (role !== original.role) patch.role = role;
  if (isActive !== original.isActive) patch.is_active = isActive;
  if (password) {
    if (password.length < 8) throw new Error('Kata sandi baru minimal 8 karakter.');
    patch.password = password;
  }

  if (Object.keys(patch).length === 0) return original;
  return toPublicUser(await usersApi.update(original.id, patch));
}

export async function deleteManagedUser(userId) {
  await usersApi.remove(userId);
}
