import { get, post, put, del } from './http';

const slotBody = ({ day, subjectId, room, startTime, endTime, facultyId }) => ({
  day,
  subjectId,
  room,
  startTime,
  endTime,
  ...(facultyId !== undefined ? { facultyId } : {})
});

export const getMyTimetable = () => get('/api/timetable/me');
export const getClassesToday = () => get('/api/timetable/today');
export const getAdminTimetable = () => get('/api/admin/timetable');
export const createAdminTimetableSlot = (input) => post('/api/admin/timetable', slotBody(input));
export const updateAdminTimetableSlot = (id, input) => put(`/api/admin/timetable/${id}`, slotBody(input));
export const deleteAdminTimetableSlot = (id) => del(`/api/admin/timetable/${id}`);
