export const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export const request = async (method, path, body) => {
  const isLogin = path === '/api/auth/login';
  const headers = { 'Content-Type': 'application/json' };
  const token = sessionStorage.getItem('campus_token');
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new Error('Cannot reach the server. Check that the backend is running.');
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !isLogin) {
      sessionStorage.removeItem('campus_token');
      sessionStorage.removeItem('campus_user');
      window.location.assign('/login');
      throw new Error('Session expired. Please sign in again.');
    }
    throw new Error(data?.error || `Request failed (${response.status})`);
  }

  return data;
};

export const get = (path) => request('GET', path);
export const post = (path, body) => request('POST', path, body);
export const put = (path, body) => request('PUT', path, body);
export const patch = (path, body) => request('PATCH', path, body);
export const del = (path) => request('DELETE', path);
