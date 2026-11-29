import { getMyAssignments } from './assignments';
import { getMyAttendance } from './attendance';
import { getCurrentUser } from './auth';
import { getAllNotices, getMyNotices } from './notices';
import { getClassesToday, getMyTimetable } from './timetable';
import { getAdminStats, getFacultyOfferingRoster, getFacultyOfferings } from './users';
import { copilotLogs, SUBJECTS, USERS } from '../mock/db';

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PRIVATE_FIELD_TERMS = ['password', 'passwords', 'passcode', 'passcodes', 'credential', 'credentials', 'email', 'emails', 'phone', 'phones', 'mobile', 'usn', 'roll number', 'student id', 'faculty id', 'personal details', 'private details'];
const GENERIC_NAME_TOKENS = ['admin', 'office', 'sdmit', 'dr', 'prof'];

const normalize = (value) => (value || '')
  .toLowerCase()
  .replace(/[^a-z0-9@]+/g, ' ')
  .trim()
  .replace(/\s+/g, ' ');

const includesTerm = (text, term) => {
  const normalizedText = ` ${normalize(text)} `;
  const normalizedTerm = ` ${normalize(term)} `;
  return normalizedTerm.length > 2 && normalizedText.includes(normalizedTerm);
};

const includesAny = (text, terms) => terms.some((term) => includesTerm(text, term));

const findMentionedSubjects = (question) => SUBJECTS.filter((subject) => (
  [subject.name, subject.code, subject.shortName].some((term) => includesTerm(question, term))
));

const findMentionedDay = (question) => {
  const matchedDay = DAYS.find((day) => includesTerm(question, day));
  if (matchedDay) return matchedDay;
  if (includesTerm(question, 'tomorrow')) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return DAYS[tomorrow.getDay()];
  }
  const today = DAYS[new Date().getDay()];
  return today === 'Sunday' ? 'Monday' : today;
};

const mentionsAnotherPerson = (question, currentUser) => {
  const normalizedQuestion = normalize(question);
  const currentUserId = currentUser?.id;
  const mentionedUser = USERS.find((user) => {
    if (user.id === currentUserId) return false;
    const localEmail = user.email.split('@')[0];
    const nameTokens = user.name.split(/[ .]+/).filter((token) => token.length >= 4 && !GENERIC_NAME_TOKENS.includes(token.toLowerCase()));
    return [
      user.name,
      ...nameTokens,
      user.id,
      user.email,
      localEmail,
      user.usn,
      user.phone
    ].filter(Boolean).some((term) => includesTerm(normalizedQuestion, term));
  });
  if (mentionedUser) return true;

  const asksAboutAnotherPerson = /\b(another|someone|anyone|other student|other faculty|other person|other people|classmate|their|his|her)\b/.test(normalizedQuestion);
  const asksForPrivateInformation = includesAny(normalizedQuestion, [
    'attendance', 'assignment', 'timetable', 'schedule', 'notice', 'account', 'record', 'marks', 'personal'
  ]);
  return asksAboutAnotherPerson && asksForPrivateInformation;
};

const sanitizeQuestionForLog = (question, currentUser) => {
  if (includesAny(question, ['password', 'passcode', 'credential'])) {
    return '[sensitive credential request redacted]';
  }
  let safeQuestion = question.slice(0, 500)
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[redacted email]')
    .replace(/\b\d[A-Z]{2}\d{2}[A-Z]{2}\d{3}\b/gi, '[redacted student number]')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, '[redacted phone]');

  USERS.forEach((user) => {
    if (user.id === currentUser?.id) return;
    const nameTokens = user.name.split(/[ .]+/).filter((token) => token.length >= 4 && !GENERIC_NAME_TOKENS.includes(token.toLowerCase()));
    [user.name, ...nameTokens, user.id, user.usn].filter(Boolean).forEach((value) => {
      const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      safeQuestion = safeQuestion.replace(new RegExp(escaped, 'gi'), '[redacted person]');
    });
  });
  return safeQuestion;
};

const saveLog = (role, question, currentUser, toolUsed, status) => {
  copilotLogs.push({
    id: `copilot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    question: sanitizeQuestionForLog(question, currentUser),
    toolUsed,
    status,
    timestamp: new Date().toISOString()
  });
};

const completeRequest = (role, question, currentUser, answer, toolUsed, status) => {
  saveLog(role, question, currentUser, toolUsed, status);
  return { answer, toolUsed, status };
};

const getSubjectSummary = async (subjectId) => {
  const attendance = await getMyAttendance();
  const subjects = subjectId
    ? attendance.subjects.filter((subject) => subject.subjectId === subjectId)
    : attendance.subjects;
  if (!subjects.length) return 'No attendance records are available for that subject.';

  const details = subjects.map((subject) => (
    `• ${subject.subjectName}: ${subject.percentage}% (${subject.attended}/${subject.total} classes)${subject.isLowAttendance ? ' — below 75%' : ''}`
  ));
  const overall = subjectId ? '' : `Your overall attendance is ${attendance.overallPercentage}%. `;
  return `${overall}${details.join('\n')}`;
};

const getTimetableSummary = async (question, subjectId, weekly = false) => {
  const timetable = await getMyTimetable();
  const subject = subjectId ? SUBJECTS.find((item) => item.id === subjectId) : null;
  const day = findMentionedDay(question);
  const selectedSlots = timetable.filter((slot) => (
    (!subject || slot.code === subject.code || slot.code.startsWith(`${subject.code}-`))
    && (weekly || slot.day === day)
  ));

  if (!selectedSlots.length) {
    const period = weekly ? 'this week' : `on ${day}`;
    return subject
      ? `There are no scheduled classes for ${subject.name} ${period}.`
      : `There are no scheduled classes ${period}.`;
  }

  const slots = selectedSlots.sort((first, second) => (
    first.day === second.day ? (first.slot || 0) - (second.slot || 0) : DAYS.indexOf(first.day) - DAYS.indexOf(second.day)
  ));
  const lines = slots.map((slot) => (
    `• ${slot.day} ${slot.time}: ${slot.subject} (${slot.code}) in ${slot.room}${slot.faculty ? ` with ${slot.faculty}` : ''}`
  ));
  const label = weekly ? 'weekly timetable' : `${day} timetable`;
  return `Your ${label}:\n${lines.join('\n')}`;
};

const getNextClassSummary = async (subjectId) => {
  const { day, slots } = await getClassesToday();
  const subject = subjectId ? SUBJECTS.find((item) => item.id === subjectId) : null;
  const matchingSlots = slots.filter((slot) => (
    !subject || slot.code === subject.code || slot.code.startsWith(`${subject.code}-`)
  ));
  const nextClass = matchingSlots[0];
  if (!nextClass) {
    return subject
      ? `There are no ${subject.name} classes scheduled for ${day}.`
      : `There are no classes scheduled for ${day}.`;
  }
  return `Your next scheduled class for ${day} is ${nextClass.subject} at ${nextClass.time} in ${nextClass.room} with ${nextClass.faculty}.`;
};

const getPendingAssignmentsSummary = async () => {
  const { assignments, pendingCount, overdueCount } = await getMyAssignments();
  const pending = assignments
    .filter((assignment) => ['PENDING', 'OVERDUE'].includes(assignment.status))
    .sort((first, second) => first.dueDate.localeCompare(second.dueDate));
  if (!pending.length) return 'You have no pending or overdue assignments.';
  return `You have ${pendingCount} pending and ${overdueCount} overdue assignments:\n${pending.map((assignment) => (
    `• ${assignment.title} (${assignment.subject}) — due ${assignment.dueDate}, ${assignment.status.toLowerCase()}`
  )).join('\n')}`;
};

const getFacultyScheduleSummary = async (question, subjectId) => {
  const timetable = await getMyTimetable();
  const subject = subjectId ? SUBJECTS.find((item) => item.id === subjectId) : null;
  const weekly = includesAny(question, ['weekly', 'this week', 'week schedule']);
  const day = findMentionedDay(question);
  const slots = timetable
    .filter((slot) => (
      (!subject || slot.code === subject.code || slot.code.startsWith(`${subject.code}-`))
      && (weekly || slot.day === day)
    ))
    .sort((first, second) => (
      first.day === second.day ? (first.slot || 0) - (second.slot || 0) : DAYS.indexOf(first.day) - DAYS.indexOf(second.day)
    ));
  if (!slots.length) return `There are no teaching sessions scheduled${weekly ? ' this week' : ` for ${day}`}.`;
  return `Your ${weekly ? 'weekly teaching schedule' : `${day} teaching schedule`}:\n${slots.map((slot) => (
    `• ${slot.day} ${slot.time}: ${slot.subject} (${slot.code}) in ${slot.room}`
  )).join('\n')}`;
};

const getFacultyAttendanceSummary = async (subjectId) => {
  const { offerings } = await getFacultyOfferings();
  const allowedOfferings = subjectId
    ? offerings.filter((offering) => offering.id === subjectId)
    : offerings;
  if (!allowedOfferings.length) return 'No matching courses are assigned to your account.';

  const summaries = await Promise.all(allowedOfferings.map(async (offering) => {
    const { students } = await getFacultyOfferingRoster(offering.id);
    const percentages = students.map((student) => student.attendancePercentage);
    const average = percentages.length
      ? Number((percentages.reduce((sum, percentage) => sum + percentage, 0) / percentages.length).toFixed(1))
      : 0;
    const shortageCount = percentages.filter((percentage) => percentage < 75).length;
    return `• ${offering.name}: ${average}% class average; ${shortageCount} of ${students.length} students below 75%`;
  }));
  return `Attendance summary for your assigned courses:\n${summaries.join('\n')}`;
};

const getRecentNoticesSummary = async (role) => {
  const notices = role === 'ADMIN' ? await getAllNotices() : await getMyNotices();
  if (!notices.length) return 'There are no recent notices available to your account.';
  return `Recent notices:\n${notices.slice(0, 5).map((notice) => (
    `• ${notice.title} [${notice.audience}] — ${notice.publishedDate}`
  )).join('\n')}`;
};

const getSystemOverviewSummary = async () => {
  const stats = await getAdminStats();
  return `System overview: ${stats.totalStudents} students, ${stats.totalFaculty} faculty, ${stats.activeUsers} active users, and ${stats.noticesPublished} published notices.`;
};

const makeTool = (name, keywords, execute) => ({
  name,
  matches: (question) => includesAny(question, keywords),
  execute
});

const isScheduleQuestion = (question) => (
  includesAny(question, ['class', 'classes', 'schedule', 'timetable', 'teaching', 'what do i have'])
  && includesAny(question, [...DAYS, 'today', 'tomorrow'])
);

const ROLE_TOOL_REGISTRY = {
  STUDENT: [
    makeTool('myNextClass', ['next class', 'upcoming class', 'next lecture'], ({ subjectId }) => getNextClassSummary(subjectId)),
    makeTool('myAttendance', ['attendance', 'shortage', '75 percent', '75%'], ({ subjectId }) => getSubjectSummary(subjectId)),
    {
      ...makeTool('myTimetable', ['timetable', 'schedule', 'class schedule', 'classes today'], ({ question, subjectId }) => getTimetableSummary(question, subjectId, includesAny(question, ['weekly', 'this week', 'week schedule']))),
      matches: (question) => includesAny(question, ['timetable', 'schedule', 'class schedule', 'classes today']) || isScheduleQuestion(question)
    },
    makeTool('myPendingAssignments', ['assignment', 'assignments', 'deadline', 'deadlines', 'due date', 'coursework'], () => getPendingAssignmentsSummary()),
    makeTool('recentNotices', ['notice', 'notices', 'announcement', 'announcements', 'circular'], ({ role }) => getRecentNoticesSummary(role))
  ],
  FACULTY: [
    {
      ...makeTool('myTeachingSchedule', ['teaching schedule', 'timetable', 'schedule', 'my classes', 'class schedule'], ({ question, subjectId }) => getFacultyScheduleSummary(question, subjectId)),
      matches: (question) => includesAny(question, ['teaching schedule', 'timetable', 'schedule', 'my classes', 'class schedule']) || isScheduleQuestion(question)
    },
    makeTool('myClassAttendanceSummary', ['attendance', 'shortage', '75 percent', '75%'], ({ subjectId }) => getFacultyAttendanceSummary(subjectId)),
    makeTool('recentNotices', ['notice', 'notices', 'announcement', 'announcements', 'circular'], ({ role }) => getRecentNoticesSummary(role))
  ],
  ADMIN: [
    makeTool('totalStudents', ['total students', 'student count', 'number of students', 'how many students'], async () => `There are ${(await getAdminStats()).totalStudents} students in the system.`),
    makeTool('totalFaculty', ['total faculty', 'faculty count', 'number of faculty', 'how many faculty'], async () => `There are ${(await getAdminStats()).totalFaculty} faculty members in the system.`),
    makeTool('activeUsers', ['active user', 'active account', 'how many active users', 'active user count'], async () => `${(await getAdminStats()).activeUsers} user accounts are active.`),
    makeTool('systemOverview', ['system overview', 'system summary', 'campus summary', 'overview', 'how many users', 'how many notices'], () => getSystemOverviewSummary()),
    makeTool('recentNotices', ['notice', 'notices', 'announcement', 'announcements', 'circular'], ({ role }) => getRecentNoticesSummary(role))
  ]
};

const isPrivateRequest = (question, currentUser) => (
  includesAny(question, PRIVATE_FIELD_TERMS)
  || mentionsAnotherPerson(question, currentUser)
);

const getUnsupportedAnswer = (role) => {
  const suggestions = {
    STUDENT: 'Ask about your attendance, timetable or next class, pending assignments, or recent notices.',
    FACULTY: 'Ask about your teaching schedule, class attendance summary, or recent notices.',
    ADMIN: 'Ask for total students, total faculty, active users, a system overview, or recent notices.'
  };
  return `I can't answer that with the available campus tools. ${suggestions[role]}`;
};

export const askCopilot = async (question) => {
  const currentUser = getCurrentUser();
  const role = ['STUDENT', 'FACULTY', 'ADMIN'].includes(currentUser?.role) ? currentUser.role : 'UNKNOWN';
  const cleanQuestion = typeof question === 'string' ? question.trim() : '';

  if (role === 'UNKNOWN') {
    return completeRequest(role, cleanQuestion, currentUser, 'Sign in with an authorized campus account to use Copilot.', null, 'BLOCKED');
  }
  if (!cleanQuestion) {
    return completeRequest(role, cleanQuestion, currentUser, 'Enter a question for Copilot.', null, 'UNKNOWN');
  }
  if (cleanQuestion.length > 500) {
    return completeRequest(role, cleanQuestion, currentUser, 'Keep your question under 500 characters.', null, 'UNKNOWN');
  }

  await delay();
  if (isPrivateRequest(cleanQuestion, currentUser)) {
    return completeRequest(role, cleanQuestion, currentUser, 'This request is blocked because Copilot cannot provide another person’s private information or sensitive account details.', null, 'BLOCKED');
  }

  const normalizedQuestion = normalize(cleanQuestion);
  if (includesAny(normalizedQuestion, ['simulate service unavailable', 'simulate copilot unavailable', 'test unavailable state'])) {
    return completeRequest(role, cleanQuestion, currentUser, 'The Copilot service is temporarily unavailable. This is a local demo simulation; no network request was made.', 'availabilitySimulation', 'UNKNOWN');
  }

  const mentionedSubjects = findMentionedSubjects(normalizedQuestion);
  if (role === 'FACULTY') {
    const unassignedSubject = mentionedSubjects.find((subject) => subject.facultyId !== currentUser.id);
    if (unassignedSubject) {
      return completeRequest(role, cleanQuestion, currentUser, 'This request is blocked because the subject is not assigned to your faculty account.', null, 'BLOCKED');
    }
  }

  const selectedSubject = mentionedSubjects[0] || null;
  const selectedTool = ROLE_TOOL_REGISTRY[role].find((tool) => tool.matches(normalizedQuestion));
  if (!selectedTool) {
    return completeRequest(role, cleanQuestion, currentUser, getUnsupportedAnswer(role), null, 'UNKNOWN');
  }

  try {
    const answer = await selectedTool.execute({
      role,
      question: cleanQuestion,
      subjectId: selectedSubject?.id || null
    });
    return completeRequest(role, cleanQuestion, currentUser, answer, selectedTool.name, 'OK');
  } catch (error) {
    console.error('Copilot tool failed:', error);
    return completeRequest(role, cleanQuestion, currentUser, 'Campus data is temporarily unavailable. Please try again later.', selectedTool.name, 'UNKNOWN');
  }
};

export const getAdminCopilotLogs = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    throw new Error('Unauthorized: Admin privilege required.');
  }
  return copilotLogs.slice().reverse().map((log) => ({
    id: log.id,
    role: log.role,
    question: log.question,
    toolUsed: log.toolUsed,
    status: log.status,
    timestamp: log.timestamp
  }));
};
