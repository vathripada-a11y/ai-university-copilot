import { SUBJECTS, TIMETABLE, USERS } from '../mock/db';
import { getCurrentUser } from './auth';

const delay = (ms = 160) => new Promise((resolve) => setTimeout(resolve, ms));

const getDayName = () => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = days[new Date().getDay()];
  // For demo realism on weekends, fallback to Monday if today is Sunday
  return today === 'Sunday' ? 'Monday' : today;
};

const requireAdmin = () => {
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    throw new Error('Unauthorized: Admin privilege required.');
  }
};

const legacyTimeToMinutes = (time) => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time || '');
  if (!match) return NaN;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return NaN;
  if (hour >= 1 && hour <= 5) hour += 12;
  return hour * 60 + minute;
};

const getSlotTimes = (slot) => {
  if (slot.startTime && slot.endTime) {
    return { startTime: slot.startTime, endTime: slot.endTime };
  }
  const [start, end] = slot.time.split(' - ');
  const startMinutes = legacyTimeToMinutes(start);
  const endMinutes = legacyTimeToMinutes(end);
  const toClock = (minutes) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  return { startTime: toClock(startMinutes), endTime: toClock(endMinutes) };
};

const toMinutes = (time) => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time || '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
};

const validateAdminSlot = ({ day, subjectId, facultyId, room, startTime, endTime }, ignoredId) => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  if (!days.includes(day)) throw new Error('Choose a valid timetable day.');
  const subject = SUBJECTS.find((item) => item.id === subjectId);
  if (!subject) throw new Error('Choose a valid subject.');
  const faculty = USERS.find((item) => item.id === facultyId && item.role === 'FACULTY');
  if (!faculty) throw new Error('Choose a valid faculty member.');
  if (!(room || '').trim()) throw new Error('Room is required.');

  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    throw new Error('End time must be after start time.');
  }

  const conflict = TIMETABLE.find((slot) => {
    if (slot.id === ignoredId || slot.day !== day) return false;
    const times = getSlotTimes(slot);
    const existingStart = toMinutes(times.startTime);
    const existingEnd = toMinutes(times.endTime);
    const overlaps = start < existingEnd && existingStart < end;
    return overlaps && (slot.facultyId === facultyId || slot.room.toLowerCase() === room.trim().toLowerCase());
  });
  if (conflict) {
    const times = getSlotTimes(conflict);
    const reason = conflict.facultyId === facultyId ? 'faculty member' : 'room';
    throw new Error(`This ${reason} already has a slot from ${times.startTime} to ${times.endTime}.`);
  }
  return { subject, faculty, startTime, endTime };
};

const normalizeSlot = (slot) => ({ ...slot, ...getSlotTimes(slot) });

export const getAdminTimetable = async () => {
  await delay();
  requireAdmin();
  return {
    timetable: TIMETABLE.map(normalizeSlot),
    subjects: SUBJECTS,
    faculty: USERS.filter((user) => user.role === 'FACULTY')
      .map(({ id, name }) => ({ id, name }))
  };
};

export const createAdminTimetableSlot = async (input) => {
  await delay();
  requireAdmin();
  const { subject, faculty, startTime, endTime } = validateAdminSlot(input);
  const slotsForDay = TIMETABLE.filter((slot) => slot.day === input.day);
  const slot = {
    id: `tt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    day: input.day,
    time: `${startTime} - ${endTime}`,
    startTime,
    endTime,
    slot: slotsForDay.length + 1,
    subject: subject.name,
    code: subject.code,
    faculty: faculty.name,
    room: input.room.trim(),
    facultyId: faculty.id
  };
  TIMETABLE.push(slot);
  return slot;
};

export const updateAdminTimetableSlot = async (slotId, input) => {
  await delay();
  requireAdmin();
  const existing = TIMETABLE.find((slot) => slot.id === slotId);
  if (!existing) throw new Error('Timetable slot not found.');
  const { subject, faculty, startTime, endTime } = validateAdminSlot(input, slotId);
  Object.assign(existing, {
    day: input.day,
    time: `${startTime} - ${endTime}`,
    startTime,
    endTime,
    subject: subject.name,
    code: subject.code,
    faculty: faculty.name,
    room: input.room.trim(),
    facultyId: faculty.id
  });
  return existing;
};

export const deleteAdminTimetableSlot = async (slotId) => {
  await delay();
  requireAdmin();
  const index = TIMETABLE.findIndex((slot) => slot.id === slotId);
  if (index < 0) throw new Error('Timetable slot not found.');
  return TIMETABLE.splice(index, 1)[0];
};

export const getMyTimetable = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser) throw new Error('Unauthenticated');

  if (currentUser.role === 'STUDENT') {
    return TIMETABLE;
  }

  if (currentUser.role === 'FACULTY') {
    return TIMETABLE.filter((slot) => slot.facultyId === currentUser.id);
  }

  return TIMETABLE;
};

export const getClassesToday = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser) throw new Error('Unauthenticated');

  const currentDay = getDayName();
  let daySlots = TIMETABLE.filter((slot) => slot.day === currentDay);

  if (currentUser.role === 'FACULTY') {
    daySlots = daySlots.filter((slot) => slot.facultyId === currentUser.id);
  }

  return {
    day: currentDay,
    count: daySlots.length,
    slots: daySlots,
    nextClass: daySlots[0] || null
  };
};
