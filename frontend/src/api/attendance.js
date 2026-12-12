import { get, put } from './http';
import { todayISO } from '../utils/dates';

export const getMyAttendance = () => get('/api/attendance/me');
export const getFacultyAttendanceStats = () => get('/api/faculty/attendance/stats');
export const getFacultyAttendanceRoster = (subjectId, date = todayISO()) =>
  get(`/api/faculty/offerings/${subjectId}/attendance?date=${encodeURIComponent(date)}`);
export const markFacultyAttendance = (subjectId, date, entries) =>
  put(`/api/faculty/offerings/${subjectId}/attendance`, { date, entries });
export const getAdminAttendanceOverview = () => get('/api/admin/attendance');
