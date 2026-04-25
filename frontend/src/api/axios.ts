import axios from 'axios';

// Determine base URL depending on whether we are in dev (localhost) or prod (docker/nginx reverse proxy)
const isDevelopment = import.meta.env.DEV;
const apiBaseURL = isDevelopment 
  ? `http://${window.location.hostname}:5000/api` 
  : '/api';

const api = axios.create({
  baseURL: apiBaseURL,
});

// Interceptor to add Authorization header
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor to handle authentication errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      // Token is missing, expired, or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export default api;
