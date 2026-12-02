import { ATTENDANCE, ATTENDANCE_LOG, SUBJECTS, TIMETABLE, USERS } from '../mock/db';
import { getCurrentUser } from './auth';
import { endOfDayLocal, isAfterToday, todayISO } from '../utils/dates';

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

const getFacultySubject = (subjectId, facultyId) => SUBJECTS.find((item) => (
  item.id === subjectId && item.facultyId === facultyId
));

const getEnrolledStudents = (faculty) => USERS
  .filter((user) => user.role === 'STUDENT' && user.department === faculty.department)
  .sort((first, second) => first.usn.localeCompare(second.usn));

const getMarkedRecords = (studentId, subjectId) => {
  const recordsByDate = new Map();
  ATTENDANCE_LOG
    .filter((entry) => entry.studentId === studentId && entry.subjectId === subjectId)
    .forEach((entry) => recordsByDate.set(entry.date, entry));
  return [...recordsByDate.values()];
};

const getAttendanceSummary = (studentId, subjectId) => {
  const baseline = (ATTENDANCE[studentId] || []).find((record) => record.subjectId === subjectId);
  const markedRecords = getMarkedRecords(studentId, subjectId);
  const attended = (baseline?.attended || 0) + markedRecords.filter((entry) => entry.status === 'PRESENT').length;
  const total = (baseline?.total || 0) + markedRecords.length;
  return { attended, total, percentage: total ? Number(((attended / total) * 100).toFixed(1)) : 0 };
};

export const getMyAttendance = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'STUDENT') {
    throw new Error('Unauthorized: Student session required.');
  }

  // Retrieve attendance for the current student
  const seededRecords = ATTENDANCE[currentUser.id] || [];
  const studentRecords = SUBJECTS.map((subject) => seededRecords.find((record) => record.subjectId === subject.id) || {
    subjectId: subject.id,
    subjectName: subject.name,
    code: subject.code,
    attended: 0,
    total: 0,
    faculty: USERS.find((user) => user.id === subject.facultyId)?.name || 'Faculty'
  });

  let totalAttended = 0;
  let totalClasses = 0;
  const subjects = studentRecords.map((rec) => {
    const markedRecords = getMarkedRecords(currentUser.id, rec.subjectId);
    const attended = rec.attended + markedRecords.filter((entry) => entry.status === 'PRESENT').length;
    const total = rec.total + markedRecords.length;
    totalAttended += attended;
    totalClasses += total;
    const pct = total > 0 ? parseFloat(((attended / total) * 100).toFixed(1)) : 0;
    return {
      ...rec,
      attended,
      total,
      percentage: pct,
      isLowAttendance: pct < 75.0,
      shortageCount: pct < 75.0 ? Math.ceil((0.75 * total - attended) / 0.25) : 0
    };
  });

  const overallPercentage = totalClasses > 0
    ? parseFloat(((totalAttended / totalClasses) * 100).toFixed(1))
    : 0;

  const lowAttendanceSubjects = subjects.filter((s) => s.isLowAttendance);

  return {
    overallPercentage,
    totalAttended,
    totalClasses,
    subjects,
    hasWarning: lowAttendanceSubjects.length > 0,
    lowAttendanceSubjects
  };
};

export const getFacultyAttendanceStats = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'FACULTY') {
    throw new Error('Unauthorized: Faculty session required.');
  }

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = days[endOfDayLocal(todayISO()).getDay()];
  const todayForSchedule = today === 'Sunday' ? 'Monday' : today;
  const todaySubjects = [...new Set(TIMETABLE
    .filter((slot) => (
      slot.day === todayForSchedule
      && SUBJECTS.some((subject) => subject.id === slot.offeringId && subject.facultyId === currentUser.id)
    ))
    .map((slot) => slot.offeringId)
    .filter(Boolean))];
  const enrolledStudents = getEnrolledStudents(currentUser);
  const todayDate = todayISO();
  const pendingToMarkCount = todaySubjects.filter((subjectId) => (
    enrolledStudents.some((student) => !ATTENDANCE_LOG.some((entry) => (
      entry.subjectId === subjectId && entry.studentId === student.id && entry.date === todayDate
    )))
  )).length;
  const weekStart = endOfDayLocal(todayISO());
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  weekStart.setHours(0, 0, 0, 0);
  const weekStartISO = `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, '0')}-${String(weekStart.getDate()).padStart(2, '0')}`;
  const ownedSubjectIds = new Set(SUBJECTS
    .filter((subject) => subject.facultyId === currentUser.id)
    .map((subject) => subject.id));
  const weekRecords = ATTENDANCE_LOG.filter((entry) => (
    ownedSubjectIds.has(entry.subjectId) && entry.date >= weekStartISO
  ));
  const markedClasses = new Set(weekRecords.map((entry) => `${entry.subjectId}:${entry.date}`));
  const presentCount = weekRecords.filter((entry) => entry.status === 'PRESENT').length;

  return {
    pendingToMarkCount,
    classesMarkedThisWeek: markedClasses.size,
    averageClassAttendance: weekRecords.length
      ? Number(((presentCount / weekRecords.length) * 100).toFixed(1))
      : 0
  };
};

export const getFacultyAttendanceRoster = async (subjectId, date = todayISO()) => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'FACULTY') {
    throw new Error('Unauthorized: Faculty session required.');
  }

  const subject = getFacultySubject(subjectId, currentUser.id);
  if (!subject) throw new Error('You are not assigned to this course.');

  const attendanceByStudent = new Map(
    ATTENDANCE_LOG
      .filter((record) => record.subjectId === subjectId && record.date === date)
      .map((record) => [record.studentId, record.status])
  );
  const students = getEnrolledStudents(currentUser).map((student) => ({
      id: student.id,
      name: student.name,
      usn: student.usn,
      status: attendanceByStudent.get(student.id) || ''
    }));

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const selectedDate = endOfDayLocal(date);
  const hasClassScheduled = TIMETABLE.some((slot) => (
    slot.offeringId === subject.id
    && slot.day === days[selectedDate.getDay()]
  ));

  return { subject, date, students, hasClassScheduled };
};

export const markFacultyAttendance = async (subjectId, date, entries) => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'FACULTY') {
    throw new Error('Unauthorized: Faculty session required.');
  }

  const subject = getFacultySubject(subjectId, currentUser.id);
  if (!subject) throw new Error('You are not assigned to this course.');
  if (!date) throw new Error('Attendance date is required.');
  const parsedDate = endOfDayLocal(date);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new Error('Choose a valid attendance date.');
  }
  if (isAfterToday(date)) throw new Error('Attendance cannot be marked for a future date');
  const earliestDate = endOfDayLocal(todayISO());
  earliestDate.setHours(0, 0, 0, 0);
  earliestDate.setDate(earliestDate.getDate() - 60);
  parsedDate.setHours(0, 0, 0, 0);
  if (parsedDate < earliestDate) throw new Error('Attendance can only be marked up to 60 days in the past');
  const roster = getEnrolledStudents(currentUser);
  if (!Array.isArray(entries) || entries.length !== roster.length || entries.length === 0) {
    throw new Error('Attendance roster is empty.');
  }

  const validStudents = new Set(roster.map((student) => student.id));
  const submittedIds = new Set();
  for (const entry of entries) {
    if (!validStudents.has(entry.studentId) || submittedIds.has(entry.studentId)) {
      throw new Error('Attendance contains an invalid or duplicate student.');
    }
    if (!['PRESENT', 'ABSENT'].includes(entry.status)) {
      throw new Error('Choose present or absent for every student.');
    }
    submittedIds.add(entry.studentId);
  }
  if (submittedIds.size !== validStudents.size) {
    throw new Error('Attendance must be marked for every enrolled student.');
  }

  for (const entry of entries) {
    const existingIndex = ATTENDANCE_LOG.findIndex((record) => (
      record.subjectId === subjectId && record.date === date && record.studentId === entry.studentId
    ));
    const record = {
      subjectId,
      date,
      studentId: entry.studentId,
      status: entry.status,
      markedBy: currentUser.id
    };
    if (existingIndex >= 0) ATTENDANCE_LOG[existingIndex] = record;
    else ATTENDANCE_LOG.push(record);
  }

  return { savedCount: entries.length };
};

export const getAdminAttendanceOverview = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    throw new Error('Unauthorized: Admin privilege required.');
  }

  const students = USERS
    .filter((user) => user.role === 'STUDENT')
    .sort((first, second) => first.name.localeCompare(second.name));
  const rows = students.flatMap((student) => SUBJECTS.map((subject) => {
    const baseline = (ATTENDANCE[student.id] || []).find((record) => record.subjectId === subject.id);
    const recordsByDate = new Map();
    ATTENDANCE_LOG
      .filter((record) => record.studentId === student.id && record.subjectId === subject.id)
      .forEach((record) => recordsByDate.set(record.date, record));
    const marked = [...recordsByDate.values()];
    const attended = (baseline?.attended || 0) + marked.filter((record) => record.status === 'PRESENT').length;
    const total = (baseline?.total || 0) + marked.length;
    const percentage = total ? Number(((attended / total) * 100).toFixed(1)) : 0;
    return {
      studentId: student.id,
      studentName: student.name,
      usn: student.usn || '—',
      subjectId: subject.id,
      subjectName: subject.name,
      code: subject.code,
      attended,
      total,
      percentage
    };
  }));

  return {
    rows,
    subjects: SUBJECTS.map(({ id, name, code }) => ({ id, name, code }))
  };
};
