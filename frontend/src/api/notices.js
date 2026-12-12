import { get, post, put, del } from './http';

export const getMyNotices = () => get('/api/notices/me');
export const getFacultyNoticeAudiences = () => get('/api/faculty/notices/audiences');
export const publishFacultyNotice = ({ title, body, audience }) =>
  post('/api/faculty/notices', { title, body, audience });
export const getAllNotices = () => get('/api/admin/notices');
export const saveAdminNotice = (noticeId, { title, content, audience }) =>
  noticeId
    ? put(`/api/admin/notices/${noticeId}`, { title, content, audience })
    : post('/api/admin/notices', { title, content, audience });
export const deleteAdminNotice = (noticeId) => del(`/api/admin/notices/${noticeId}`);
