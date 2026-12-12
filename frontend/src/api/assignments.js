import { get, post } from './http';

export const getMyAssignments = () => get('/api/assignments/me');
export const submitAssignment = (id, { text, fileName } = {}) => {
  if (!(text || '').trim() && !(fileName || '').trim()) {
    throw new Error('Add submission text or a file name before submitting.');
  }
  return post(`/api/assignments/${id}/submit`, { text, fileName });
};
export const getFacultyAssignments = () => get('/api/faculty/assignments');
export const getAssignmentSubmissions = (id) => get(`/api/faculty/assignments/${id}/submissions`);
export const createFacultyAssignment = ({ subjectId, title, description, deadline }) =>
  post('/api/faculty/assignments', { subjectId, title, description, deadline });
