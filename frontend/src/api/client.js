function resolveApiBase() {
  const configured = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (!configured) {
    return import.meta.env.DEV ? 'http://127.0.0.1:8000/api' : '/api';
  }
  if (/^https?:\/\//i.test(configured) && !configured.endsWith('/api')) {
    return `${configured}/api`;
  }
  return configured;
}

const API_BASE = resolveApiBase();

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let errBody = null;
    try {
      errBody = await res.json();
      if (errBody.detail) {
        message = typeof errBody.detail === 'string' ? errBody.detail : JSON.stringify(errBody.detail);
      } else if (errBody.message) {
        message = errBody.message;
      }
    } catch {
      // ignore json parse failure
    }
    const error = new Error(message);
    error.status = res.status;
    error.data = errBody;
    throw error;
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'Backend API returned non-JSON response. Ensure FastAPI is running and VITE_API_BASE_URL is configured.',
    );
  }
  const data = await res.json();
  const method = (options.method || 'GET').toUpperCase();
  if (
    typeof window !== 'undefined' &&
    !path.startsWith('/notifications') &&
    (method !== 'GET' ||
      path.startsWith('/hbase/tables') ||
      path === '/analytics/patterns')
  ) {
    window.dispatchEvent(new Event('notifications:refresh'));
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),
  getDashboard: () => request('/dashboard'),
  getNotifications: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const str = qs.toString();
    return request(str ? `/notifications?${str}` : '/notifications');
  },
  getUnreadNotificationCount: () => request('/notifications/unread-count'),
  markNotificationRead: (id) =>
    request(`/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }),
  markAllNotificationsRead: () =>
    request('/notifications/read-all', { method: 'POST' }),
  deleteNotification: (id) =>
    request(`/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  clearAllNotifications: () =>
    request('/notifications', { method: 'DELETE' }),
  getNotificationPreferences: () => request('/notifications/preferences'),
  updateNotificationPreferences: (payload) =>
    request('/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getWildlife: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    return request(`/wildlife?${qs.toString()}`);
  },
  getWildlifeById: (id) => request(`/wildlife/${encodeURIComponent(id)}`),
  createWildlife: (payload) =>
    request('/wildlife', { method: 'POST', body: JSON.stringify(payload) }),
  updateWildlife: (id, payload) =>
    request(`/wildlife/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteWildlife: (id) =>
    request(`/wildlife/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getExportWildlifeUrl: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    return `${API_BASE}/wildlife/export?${qs.toString()}`;
  },
  getSpeciesAnalysis: (species) =>
    request(species ? `/species?species=${encodeURIComponent(species)}` : '/species'),
  getTrends: (granularity = 'monthly', year = '') => {
    const qs = new URLSearchParams({ granularity });
    if (year) qs.set('year', String(year));
    return request(`/analytics/trends?${qs.toString()}`);
  },
  getMigration: () => request('/analytics/migration'),
  getRegions: (region = '', species = '') => {
    const qs = new URLSearchParams();
    if (region) qs.set('region', region);
    if (species) qs.set('species', species);
    const str = qs.toString();
    return request(str ? `/analytics/regions?${str}` : '/analytics/regions');
  },
  getPatterns: () => request('/analytics/patterns'),
  uploadCsv: (file, dryRun = false) => {
    const form = new FormData();
    form.append('file', file);
    form.append('dry_run', String(dryRun));
    return request('/upload', { method: 'POST', body: form });
  },
  getSampleCsvUrl: () => `${API_BASE}/sample-csv`,
  resetDemoData: () => request('/data/reset-demo', { method: 'POST' }),
  getReport: (reportType, startDate = '', endDate = '') => {
    const qs = new URLSearchParams({ report_type: reportType, format: 'json' });
    if (startDate) qs.set('start_date', startDate);
    if (endDate) qs.set('end_date', endDate);
    return request(`/reports?${qs.toString()}`);
  },
  getReportCsvUrl: (reportType, startDate = '', endDate = '') => {
    const qs = new URLSearchParams({ report_type: reportType, format: 'csv' });
    if (startDate) qs.set('start_date', startDate);
    if (endDate) qs.set('end_date', endDate);
    return `${API_BASE}/reports?${qs.toString()}`;
  },
  getHBaseStatus: () => request('/hbase/status'),
  getHBaseTables: () => request('/hbase/tables'),
  initHBaseTables: (payload) =>
    request('/hbase/init', {
      method: 'POST',
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    }),
  seedHBase: () => request('/hbase/seed', { method: 'POST' }),
  inspectHBaseRow: (tableName, rowKey) =>
    request(`/hbase/row?table_name=${encodeURIComponent(tableName)}&row_key=${encodeURIComponent(rowKey)}`),
  switchMode: (payload) =>
    request('/mode', { method: 'POST', body: JSON.stringify(payload) }),
};
