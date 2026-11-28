/**
 * Katalog endpoint backend ORBIT (prefix /api/v1 sudah termasuk di API_BASE_URL).
 */
import { apiRequest, apiUpload } from './api';

const enc = encodeURIComponent;

export const authApi = {
  login: (email, password) =>
    apiRequest('/auth/login', { method: 'POST', body: { email, password }, auth: false }),
  register: ({ fullName, email, password }) =>
    apiRequest('/auth/register', {
      method: 'POST',
      body: { full_name: fullName, email, password },
      auth: false,
    }),
  me: (signal) => apiRequest('/auth/me', { signal }),
  logout: (token) =>
    apiRequest('/auth/logout', { method: 'POST', token, auth: !token }),
};

export const usersApi = {
  list: () => apiRequest('/users'),
  create: ({ fullName, email, password, role }) =>
    apiRequest('/users', { method: 'POST', body: { full_name: fullName, email, password, role } }),
  update: (id, patch) => apiRequest(`/users/${id}`, { method: 'PATCH', body: patch }),
  remove: (id) => apiRequest(`/users/${id}`, { method: 'DELETE' }),
};

export const analysesApi = {
  list: () => apiRequest('/analyses'),
  uploadTransactions: (file, opts) => apiUpload('/analyses', file, opts),
  importRfm: (file, opts) => apiUpload('/analyses/import-rfm', file, opts),

  overview: (id) => apiRequest(`/analyses/${enc(id)}/overview`),
  dashboard: (id) => apiRequest(`/analyses/${enc(id)}/dashboard`),
  eda: (id) => apiRequest(`/analyses/${enc(id)}/eda`),

  run: (id, { c = 4, m = 2, seed = 42 } = {}) =>
    apiRequest(`/analyses/${enc(id)}/run`, { method: 'POST', body: { fcm: { c, m, seed } } }),

  segments: (id, params) => apiRequest(`/analyses/${enc(id)}/segments`, { query: params }),
  membershipFunctions: (id) => apiRequest(`/analyses/${enc(id)}/membership-functions`),
  rules: (id) => apiRequest(`/analyses/${enc(id)}/rules`),
  evaluation: (id) => apiRequest(`/analyses/${enc(id)}/evaluation`),
  insights: (id) => apiRequest(`/analyses/${enc(id)}/insights`),

  customer: (id, customerId) => apiRequest(`/analyses/${enc(id)}/customers/${enc(customerId)}`),
  predict: (id, { recency, frequency, monetary }) =>
    apiRequest(`/analyses/${enc(id)}/predict`, { method: 'POST', body: { recency, frequency, monetary } }),
  predictBatch: (id, file, opts) => apiUpload(`/analyses/${enc(id)}/predict-batch`, file, opts),

  exportFile: (id, format) =>
    apiRequest(`/analyses/${enc(id)}/export`, { query: { format }, responseType: 'blob' }),
};
