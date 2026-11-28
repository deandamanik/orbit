/**
 * Klien HTTP ORBIT — satu-satunya tempat frontend berkomunikasi dengan backend FastAPI.
 *
 * - Base URL diambil dari VITE_API_BASE_URL.
 * - Token JWT disisipkan otomatis sebagai `Authorization: Bearer <token>`.
 * - Respons 401 pada request terautentikasi memicu handler global (logout).
 * - Pesan `detail` dari FastAPI dipetakan menjadi ApiError.
 */

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, detail = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

let accessToken = null;
let onUnauthorized = () => {};

/** Atur token JWT aktif untuk setiap request terautentikasi berikutnya. */
export function setAccessToken(token) {
  accessToken = token || null;
}

/** Atur handler global saat menerima HTTP 401 pada request terautentikasi. */
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler || (() => {});
}

const STATUS_MESSAGES = {
  400: 'Permintaan tidak valid.',
  401: 'Sesi Anda berakhir. Silakan masuk kembali.',
  403: 'Anda tidak memiliki akses ke fitur ini.',
  404: 'Data tidak ditemukan.',
  409: 'Data belum siap untuk aksi ini.',
  413: 'Ukuran file melebihi batas server.',
  422: 'Data yang dikirim tidak valid.',
  500: 'Terjadi kesalahan pada server. Coba lagi beberapa saat.',
};

/** Format error FastAPI (`detail` string atau array validasi Pydantic). */
export function formatErrorDetail(detail, status) {
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => {
        const field = Array.isArray(item.loc) ? item.loc.filter((p) => p !== 'body').join('.') : '';
        return field ? `${field}: ${item.msg}` : item.msg;
      })
      .join('; ');
  }
  return STATUS_MESSAGES[status] || `Terjadi kesalahan (${status}).`;
}

function buildUrl(path, query) {
  const url = new URL(`${API_BASE_URL}${path}`);
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, value);
    }
  });
  return url.toString();
}

function parseJson(text) {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

function filenameFromDisposition(header, fallback) {
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header || '');
  return match ? decodeURIComponent(match[1]) : fallback;
}

async function handleErrorResponse(response, auth) {
  let detail = null;
  try {
    detail = (await response.json()).detail;
  } catch {
    // Respons non-JSON tetap memakai pesan status bawaan.
  }
  if (response.status === 401 && auth) {
    onUnauthorized();
  }
  throw new ApiError(formatErrorDetail(detail, response.status), {
    status: response.status,
    detail,
  });
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    query,
    signal,
    auth = true,
    token: explicitToken,
    responseType = 'json',
  } = options;

  const headers = { Accept: responseType === 'blob' ? '*/*' : 'application/json' };
  const token = explicitToken || (auth ? accessToken : null);
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (body instanceof FormData || body instanceof URLSearchParams) {
    payload = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: payload,
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(
      `Tidak dapat terhubung ke server ORBIT (${API_BASE_URL}). Pastikan backend berjalan.`,
      { status: 0 }
    );
  }

  if (!response.ok) await handleErrorResponse(response, auth);
  if (response.status === 204) return null;
  if (responseType === 'blob') {
    return {
      blob: await response.blob(),
      filename: filenameFromDisposition(response.headers.get('Content-Disposition'), 'orbit-export'),
    };
  }
  return response.json();
}

export function apiUpload(path, file, { fieldName = 'file', onProgress, signal } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', buildUrl(path));
    xhr.setRequestHeader('Accept', 'application/json');
    if (accessToken) xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onerror = () =>
      reject(new ApiError(`Tidak dapat terhubung ke server ORBIT (${API_BASE_URL}).`, { status: 0 }));
    xhr.onabort = () => reject(new DOMException('Upload dibatalkan', 'AbortError'));
    xhr.onload = () => {
      const data = parseJson(xhr.responseText);
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
        return;
      }
      if (xhr.status === 401) onUnauthorized();
      reject(
        new ApiError(formatErrorDetail(data?.detail, xhr.status), {
          status: xhr.status,
          detail: data?.detail,
        })
      );
    };

    if (signal) signal.addEventListener('abort', () => xhr.abort(), { once: true });
    const form = new FormData();
    form.append(fieldName, file);
    xhr.send(form);
  });
}
