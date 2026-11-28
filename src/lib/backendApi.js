import { apiRequest } from './api';
import { downloadBlob } from './format';

/**
 * Compatibility wrapper for contributor pages until migrated directly to
 * `endpoints.js` and `adapters.js` in FE-2/FE-3.
 */
export function requestBackend(path, { token, method = 'GET', body } = {}) {
  return apiRequest(path, { method, body, token });
}

export async function downloadAnalysisExport(analysisId, format, token) {
  const { blob, filename } = await apiRequest(
    `/analyses/${encodeURIComponent(analysisId)}/export`,
    {
      query: { format },
      token,
      responseType: 'blob',
    }
  );
  downloadBlob(blob, filename || `orbit_${analysisId}.${format}`);
}
