import axios from 'axios';
import { TOKEN_KEY } from '../utils/constants.js';
import { publishDataChanged } from './tabSync.js';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 20000 });

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => {
    const method = res.config.method?.toLowerCase();
    const url = res.config.url || '';
    const authRequest = url.startsWith('/auth/') && !url.startsWith('/auth/register');
    if (method && method !== 'get' && !authRequest && !url.startsWith('/admin/auth/')) {
      publishDataChanged();
    }
    return res;
  },
  (err) => {
    if (err.response?.status === 401 && sessionStorage.getItem(TOKEN_KEY)) {
      window.dispatchEvent(new Event('savenear:unauthorized'));
    }
    return Promise.reject(err);
  }
);

export default api;
