import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('opplyn_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/register')) {
      localStorage.removeItem('opplyn_token');
      localStorage.removeItem('opplyn_user');
    }
    const message =
      error.response?.data?.details?.join(', ') ||
      error.response?.data?.message ||
      error.message ||
      'Request failed';
    return Promise.reject(new Error(message));
  }
);

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  getProfile: () => api.get('/profile').then((r) => r.data),
  updateProfile: (payload) => api.put('/profile', payload).then((r) => r.data),
};

export const dashboardAPI = {
  getDashboard: () => api.get('/dashboard').then((r) => r.data),
};

export const applicationsAPI = {
  list: (params) => api.get('/applications', { params }).then((r) => r.data),
  getById: (id) => api.get(`/applications/${id}`).then((r) => r.data),
  create: (payload) => api.post('/applications', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/applications/${id}`, payload).then((r) => r.data),
  updateTimelineNote: (id, entryId, note) =>
    api.patch(`/applications/${id}/timeline/${entryId}`, { note }).then((r) => r.data),
  remove: (id) => api.delete(`/applications/${id}`).then((r) => r.data),
};

export const followUpsAPI = {
  list: (params) => api.get('/followups', { params }).then((r) => r.data),
  create: (payload) => api.post('/followups', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/followups/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/followups/${id}`).then((r) => r.data),
};

export const interviewsAPI = {
  list: (params) => api.get('/interviews', { params }).then((r) => r.data),
  create: (payload) => api.post('/interviews', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/interviews/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/interviews/${id}`).then((r) => r.data),
};

export const preparationAPI = {
  list: (params) => api.get('/preparation', { params }).then((r) => r.data),
  getById: (id) => api.get(`/preparation/${id}`).then((r) => r.data),
  create: (payload) => api.post('/preparation', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/preparation/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/preparation/${id}`).then((r) => r.data),
};

export const insightsAPI = {
  getOverview: (params) => api.get('/insights/overview', { params }).then((r) => r.data),
  getMonthly: (params) => api.get('/insights/monthly', { params }).then((r) => r.data),
  getConversion: (params) => api.get('/insights/conversion', { params }).then((r) => r.data),
};

export const activitiesAPI = {
  list: (params) => api.get('/activities', { params }).then((r) => r.data),
  listByApplication: (applicationId, params) =>
    api.get(`/activities/${applicationId}`, { params }).then((r) => r.data),
};

export default api;
