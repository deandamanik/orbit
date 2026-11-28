const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
).replace(/\/$/, '');

function getErrorMessage(payload, status) {
  const detail = payload?.detail;
  const message = Array.isArray(detail)
    ? detail.map((item) => item.msg || JSON.stringify(item)).join(', ')
    : typeof detail === 'string'
    ? detail
    : `Permintaan API gagal (${status}).`;

  if (status === 401) {
    return `${message} Token tidak valid/kedaluwarsa atau sesi frontend masih menggunakan token simulasi.`;
  }
  if (status === 403) {
    return `${message} Endpoint ini memerlukan akses Analyst.`;
  }
  if (status === 404) {
    return `${message} Periksa apakah ID analisis berasal dari backend.`;
  }
  return message;
}

async function readErrorPayload(response) {
  const contentType = response.headers.get('content-type') || '';
  return contentType.includes('application/json')
    ? response.json()
    : { detail: await response.text() };
}

function makeRequestOptions({ token, method = 'GET', body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const options = { method, headers };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  return options;
}

export async function requestBackend(path, options = {}) {
  const response = await fetch(
    `${API_BASE_URL}${path}`,
    makeRequestOptions(options)
  );
  if (response.status === 204) return null;

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const error = new Error(
      getErrorMessage(
        typeof payload === 'string' ? { detail: payload } : payload,
        response.status
      )
    );
    error.status = response.status;
    throw error;
  }
  return payload;
}

export async function downloadAnalysisExport(analysisId, format, token) {
  const response = await fetch(
    `${API_BASE_URL}/analyses/${encodeURIComponent(analysisId)}/export?format=${encodeURIComponent(format)}`,
    makeRequestOptions({ token })
  );
  if (!response.ok) {
    const payload = await readErrorPayload(response);
    throw new Error(getErrorMessage(payload, response.status));
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') || '';
  const filename = disposition.match(/filename="?([^";]+)"?/i)?.[1]
    || `orbit_${analysisId}.${format}`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
