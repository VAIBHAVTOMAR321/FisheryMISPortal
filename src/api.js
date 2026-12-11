const API_BASE_URL = import.meta.env.DEV
  ? '/backend-api'
  : 'https://mahadevaaya.com/fisheriesmisportal/fisheriesmisportal_backend/api';

export const apiUrl = (endpoint) =>
  `${API_BASE_URL}/${endpoint.replace(/^\/+/, '')}`;

export const getCsrfToken = () => {
  const prefix = 'csrftoken=';
  const cookie = document.cookie
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(prefix));

  return cookie ? cookie.slice(prefix.length) : '';
};

export const getCsrfHeaders = () => {
  const csrfToken = getCsrfToken();
  return csrfToken ? { 'X-CSRFToken': csrfToken } : {};
};
