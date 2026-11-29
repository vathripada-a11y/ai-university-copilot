import { ATTENDANCE, ATTENDANCE_LOG, USERS, SUBJECTS, NOTICES } from '../mock/db';
import { getCurrentUser } from './auth';

const delay = (ms = 160) => new Promise((resolve) => setTimeout(resolve, ms));

export const getAdminStats = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    throw new Error('Unauthorized: Admin privilege required.');
  }

  const students = USERS.filter((u) => u.role === 'STUDENT');
  const faculty = USERS.filter((u) => u.role === 'FACULTY');

  return {
    totalStudents: students.length,
    totalFaculty: faculty.length,
    noticesPublished: NOTICES.length,
    activeUsers: USERS.filter((user) => user.isActive !== false).length
  };
};

export const getFacultyOfferings = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'FACULTY') {
    throw new Error('Unauthorized: Faculty privilege required.');
  }

  const offerings = SUBJECTS.filter((sub) => sub.facultyId === currentUser.id);

  return {
    offerings,
    count: offerings.length
  };
};

export const getFacultyOfferingRoster = async (subjectId) => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'FACULTY') {
    throw new Error('Unauthorized: Faculty privilege required.');
  }

  const offering = SUBJECTS.find((subject) => (
    subject.id === subjectId && subject.facultyId === currentUser.id
  ));
  if (!offering) throw new Error('You are not assigned to this course.');

  const students = USERS
    .filter((user) => user.role === 'STUDENT' && user.department === currentUser.department)
    .sort((first, second) => first.usn.localeCompare(second.usn))
    .map((student) => {
      const baseline = (ATTENDANCE[student.id] || []).find((record) => record.subjectId === subjectId);
      const uniqueRecords = new Map();
      ATTENDANCE_LOG
        .filter((record) => record.subjectId === subjectId && record.studentId === student.id)
        .forEach((record) => uniqueRecords.set(record.date, record));
      const marked = [...uniqueRecords.values()];
      const attended = (baseline?.attended || 0) + marked.filter((record) => record.status === 'PRESENT').length;
      const total = (baseline?.total || 0) + marked.length;
      return {
        id: student.id,
        name: student.name,
        usn: student.usn,
        attendancePercentage: total ? Number(((attended / total) * 100).toFixed(1)) : 0
      };
    });

  return { offering, students };
};

export const getAllUsers = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    throw new Error('Unauthorized: Admin privilege required.');
  }

  return USERS.map(({ password: _, ...user }) => ({
    ...user,
    isActive: user.isActive !== false
  }));
};

const requireAdmin = () => {
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    throw new Error('Unauthorized: Admin privilege required.');
  }
  return currentUser;
};

const VALID_ROLES = ['STUDENT', 'FACULTY', 'ADMIN'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const createAdminUser = async ({ name, email, role, password }) => {
  await delay();
  requireAdmin();

  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanName || !cleanEmail || !role || !password) {
    throw new Error('Name, email, role, and password are required.');
  }
  if (!EMAIL_PATTERN.test(cleanEmail)) throw new Error('Enter a valid email address.');
  if (!VALID_ROLES.includes(role)) throw new Error('Choose a valid user role.');
  if (USERS.some((user) => user.email.toLowerCase() === cleanEmail)) {
    throw new Error('A user with this email already exists.');
  }

  const user = {
    id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: cleanName,
    email: cleanEmail,
    password,
    role,
    isActive: true,
    department: 'ISE',
    ...(role === 'STUDENT' ? { semester: 5, section: 'A' } : {}),
    ...(role === 'FACULTY' ? { subjectsTaught: [] } : {})
  };
  USERS.push(user);
  const { password: _, ...safeUser } = user;
  return safeUser;
};

export const updateAdminUserRole = async (userId, role) => {
  await delay();
  requireAdmin();
  if (!VALID_ROLES.includes(role)) throw new Error('Choose a valid user role.');

  const user = USERS.find((item) => item.id === userId);
  if (!user) throw new Error('User not found.');
  user.role = role;
  return { id: user.id, role: user.role };
};

export const setAdminUserActive = async (userId, isActive) => {
  await delay();
  const currentUser = requireAdmin();
  if (typeof isActive !== 'boolean') throw new Error('Choose a valid account status.');
  if (!isActive && userId === currentUser.id) {
    throw new Error('You cannot deactivate your own account.');
  }

  const user = USERS.find((item) => item.id === userId);
  if (!user) throw new Error('User not found.');
  user.isActive = isActive;
  return { id: user.id, isActive: user.isActive };
};
