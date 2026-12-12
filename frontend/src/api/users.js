import { get, post, patch } from './http';

export const getAdminStats = () => get('/api/admin/stats');
export const getFacultyOfferings = () => get('/api/faculty/offerings');
export const getFacultyOfferingRoster = (subjectId) => get(`/api/faculty/offerings/${subjectId}/roster`);
export const getAllUsers = () => get('/api/admin/users');
export const createAdminUser = ({ name, email, role, password }) => post('/api/admin/users', { name, email, role, password });
export const updateAdminUserRole = (userId, role) => patch(`/api/admin/users/${userId}/role`, { role });
export const setAdminUserActive = (userId, isActive) => patch(`/api/admin/users/${userId}/active`, { isActive });
