import { SUBJECTS, TIMETABLE, USERS } from '../mock/db';
import { getCurrentUser } from './auth';
import { endOfDayLocal, todayISO } from '../utils/dates';

const delay = (ms = 160) => new Promise((resolve) => setTimeout(resolve, ms));

const getDayName = () => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = days[endOfDayLocal(todayISO()).getDay()];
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

const validateAdminSlot = ({ day, subjectId, room, startTime, endTime }, ignoredId) => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  if (!days.includes(day)) throw new Error('Choose a valid timetable day.');
  const subject = SUBJECTS.find((item) => item.id === subjectId);
  if (!subject) throw new Error('Choose a valid offering.');
  const faculty = USERS.find((item) => item.id === subject.facultyId && item.role === 'FACULTY');
  if (!faculty) throw new Error('The offering has no assigned faculty member.');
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
    const slotOffering = SUBJECTS.find((item) => item.id === slot.offeringId);
    return overlaps && (slotOffering?.facultyId === faculty.id || slot.room.toLowerCase() === room.trim().toLowerCase());
  });
  if (conflict) {
    const times = getSlotTimes(conflict);
    const conflictingOffering = SUBJECTS.find((item) => item.id === conflict.offeringId);
    const reason = conflictingOffering?.facultyId === faculty.id ? 'faculty member' : 'room';
    throw new Error(`This ${reason} already has a slot from ${times.startTime} to ${times.endTime}.`);
  }
  return { subject, startTime, endTime };
};

const normalizeSlot = (slot) => {
  const subject = SUBJECTS.find((item) => item.id === slot.offeringId);
  if (!subject) throw new Error(`Timetable slot ${slot.id} references an invalid offering.`);
  const faculty = USERS.find((item) => item.id === subject.facultyId && item.role === 'FACULTY');
  if (!faculty) throw new Error(`Offering ${subject.id} has no assigned faculty member.`);
  return {
    ...slot,
    ...getSlotTimes(slot),
    subject: subject.name,
    code: subject.code,
    faculty: faculty.name,
    facultyId: faculty.id
  };
};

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
  const { subject, startTime, endTime } = validateAdminSlot(input);
  const slotsForDay = TIMETABLE.filter((slot) => slot.day === input.day);
  const slot = {
    id: `tt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    day: input.day,
    time: `${startTime} - ${endTime}`,
    startTime,
    endTime,
    slot: slotsForDay.length + 1,
    offeringId: subject.id,
    room: input.room.trim(),
  };
  TIMETABLE.push(slot);
  return normalizeSlot(slot);
};

export const updateAdminTimetableSlot = async (slotId, input) => {
  await delay();
  requireAdmin();
  const existing = TIMETABLE.find((slot) => slot.id === slotId);
  if (!existing) throw new Error('Timetable slot not found.');
  const { subject, startTime, endTime } = validateAdminSlot(input, slotId);
  Object.assign(existing, {
    day: input.day,
    time: `${startTime} - ${endTime}`,
    startTime,
    endTime,
    offeringId: subject.id,
    room: input.room.trim(),
  });
  return normalizeSlot(existing);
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

  let allowedOfferingIds = null;
  if (currentUser.role === 'FACULTY') {
    allowedOfferingIds = new Set(SUBJECTS
      .filter((subject) => subject.facultyId === currentUser.id)
      .map((subject) => subject.id));
  } else if (currentUser.role === 'STUDENT') {
    const student = USERS.find((user) => user.id === currentUser.id);
    allowedOfferingIds = new Set(student?.enrolledOfferingIds || currentUser.enrolledOfferingIds || []);
  }

  return TIMETABLE
    .filter((slot) => !allowedOfferingIds || allowedOfferingIds.has(slot.offeringId))
    .map(normalizeSlot);
};

export const getClassesToday = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser) throw new Error('Unauthenticated');

  const currentDay = getDayName();
  let allowedOfferingIds = null;
  if (currentUser.role === 'FACULTY') {
    allowedOfferingIds = new Set(SUBJECTS
      .filter((subject) => subject.facultyId === currentUser.id)
      .map((subject) => subject.id));
  } else if (currentUser.role === 'STUDENT') {
    const student = USERS.find((user) => user.id === currentUser.id);
    allowedOfferingIds = new Set(student?.enrolledOfferingIds || currentUser.enrolledOfferingIds || []);
  }
  const daySlots = TIMETABLE
    .filter((slot) => slot.day === currentDay && (!allowedOfferingIds || allowedOfferingIds.has(slot.offeringId)))
    .map(normalizeSlot);

  return {
    day: currentDay,
    count: daySlots.length,
    slots: daySlots,
    nextClass: daySlots[0] || null
  };
};
