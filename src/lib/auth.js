/**
 * Temporary client-side mock authentication store for frontend development.
 * Structured with async contracts so it can be replaced directly by
 * FastAPI JWT endpoints (/api/v1/auth/login, /register, /me, /logout).
 *
 * NOTE: Not a real security mechanism; strictly for frontend flow validation.
 */

const SESSION_STORAGE_KEY = 'orbit_mock_auth_session_v1';
const USERS_STORAGE_KEY = 'orbit_mock_auth_users_v1';

const DEFAULT_MOCK_USERS = [
  {
    id: 1,
    fullName: 'Admin ORBIT',
    email: 'admin@orbit.id',
    password: 'admin123',
    role: 'admin',
    isActive: true,
    createdAt: '01 Nov 2026',
  },
  {
    id: 2,
    fullName: 'Tim Analis',
    email: 'analyst@orbit.id',
    password: 'orbit123',
    role: 'analyst',
    isActive: true,
    createdAt: '02 Nov 2026',
  },
  {
    id: 3,
    fullName: 'Kadek Lestari',
    email: 'lestari@orbit.id',
    password: 'orbit123',
    role: 'analyst',
    isActive: false,
    createdAt: '15 Nov 2026',
  },
];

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

function toPublicUser(record) {
  return {
    id: record.id,
    fullName: record.fullName,
    email: record.email,
    role: record.role,
    isActive: record.isActive,
    createdAt: record.createdAt || '28 Nov 2026',
    initials: getInitials(record.fullName),
  };
}

function readMockUsers() {
  try {
    const raw = window.localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [...DEFAULT_MOCK_USERS];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_MOCK_USERS];
  } catch {
    return [...DEFAULT_MOCK_USERS];
  }
}

function saveMockUsers(users) {
  try {
    window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // Ignore restricted storage environments.
  }
}

export function readStoredSession() {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.user?.email || !parsed?.user?.role) return null;
    return {
      ...parsed,
      user: {
        ...parsed.user,
        initials: parsed.user.initials || getInitials(parsed.user.fullName),
      },
    };
  } catch {
    return null;
  }
}

export function saveStoredSession(session) {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore restricted storage environments.
  }
}

export function clearStoredSession() {
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore restricted storage environments.
  }
}

function delay(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function authenticateMockUser({ email, password }) {
  await delay(260);

  const normalizedEmail = (email || '').trim().toLowerCase();
  const rawPassword = password || '';

  if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
    throw new Error('Masukkan alamat email yang valid.');
  }
  if (rawPassword.length < 4) {
    throw new Error('Kata sandi minimal terdiri dari 4 karakter.');
  }

  const users = readMockUsers();
  const found = users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!found) {
    throw new Error('Akun tidak ditemukan. Gunakan analyst@orbit.id atau admin@orbit.id.');
  }
  if (!found.isActive) {
    throw new Error('Akun ini berstatus nonaktif. Hubungi Administrator.');
  }
  if (found.password !== rawPassword) {
    throw new Error('Kata sandi yang dimasukkan tidak sesuai.');
  }

  const session = {
    accessToken: `mock-token-${found.role}-${found.id}`,
    user: toPublicUser(found),
  };
  saveStoredSession(session);
  return session;
}

export async function registerMockAnalyst({ fullName, email, password }) {
  await delay(300);

  const trimmedName = (fullName || '').trim();
  const normalizedEmail = (email || '').trim().toLowerCase();
  const rawPassword = password || '';

  if (trimmedName.length < 2) {
    throw new Error('Masukkan nama lengkap minimal 2 karakter.');
  }
  if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
    throw new Error('Masukkan alamat email yang valid.');
  }
  if (rawPassword.length < 8) {
    throw new Error('Kata sandi minimal terdiri dari 8 karakter.');
  }

  const users = readMockUsers();
  if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('Email sudah terdaftar. Silakan masuk menggunakan akun tersebut.');
  }

  const created = {
    id: Date.now(),
    fullName: trimmedName,
    email: normalizedEmail,
    password: rawPassword,
    role: 'analyst',
    isActive: true,
    createdAt: '28 Nov 2026',
  };

  saveMockUsers([...users, created]);
  return toPublicUser(created);
}

export function readManagedUsers() {
  return readMockUsers().map(toPublicUser);
}

export function saveManagedUser({ id, fullName, email, role, isActive, currentUserId }) {
  const trimmedName = (fullName || '').trim();
  const normalizedEmail = (email || '').trim().toLowerCase();

  if (trimmedName.length < 2) {
    throw new Error('Nama lengkap minimal terdiri dari 2 karakter.');
  }
  if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
    throw new Error('Masukkan alamat email yang valid.');
  }

  const users = readMockUsers();
  const duplicate = users.find(
    (u) => u.email.toLowerCase() === normalizedEmail && u.id !== id
  );
  if (duplicate) {
    throw new Error('Email sudah digunakan oleh akun lain.');
  }

  if (id && currentUserId && id === currentUserId) {
    if (role !== 'admin') {
      throw new Error('Admin tidak dapat menurunkan peran akun sendiri.');
    }
    if (!isActive) {
      throw new Error('Admin tidak dapat menonaktifkan akun sendiri.');
    }
  }

  let nextUsers;
  if (id) {
    nextUsers = users.map((u) =>
      u.id === id
        ? {
            ...u,
            fullName: trimmedName,
            role,
            isActive: Boolean(isActive),
          }
        : u
    );
  } else {
    nextUsers = [
      ...users,
      {
        id: Date.now(),
        fullName: trimmedName,
        email: normalizedEmail,
        password: role === 'admin' ? 'admin123' : 'orbit123',
        role: role === 'admin' ? 'admin' : 'analyst',
        isActive: Boolean(isActive),
        createdAt: '28 Nov 2026',
      },
    ];
  }

  saveMockUsers(nextUsers);
  return nextUsers.map(toPublicUser);
}

export function deleteManagedUser(userId) {
  const nextUsers = readMockUsers().filter((u) => u.id !== userId);
  saveMockUsers(nextUsers);
  return nextUsers.map(toPublicUser);
}
