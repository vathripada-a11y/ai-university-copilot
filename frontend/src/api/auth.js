import { post } from './http';

export const loginApi = async (email, password) => {
  const { token, user } = await post('/api/auth/login', { email, password });
  sessionStorage.setItem('campus_token', token);
  sessionStorage.setItem('campus_user', JSON.stringify(user));
  return user;
};

export const logoutApi = async () => {
  sessionStorage.removeItem('campus_token');
  sessionStorage.removeItem('campus_user');
  return { success: true };
};

export const getCurrentUser = () => {
  try {
    const raw = sessionStorage.getItem('campus_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
