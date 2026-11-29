import { NOTICES, SUBJECTS, USERS } from '../mock/db';
import { getCurrentUser } from './auth';

const delay = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));

export const getMyNotices = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser) throw new Error('Unauthenticated');

  let filtered = [];

  if (currentUser.role === 'ADMIN') {
    filtered = NOTICES;
  } else if (currentUser.role === 'STUDENT') {
    const sectionAudience = `SECTION ${currentUser.section}`;
    filtered = NOTICES.filter((notice) => (
      ['ALL', 'STUDENTS', sectionAudience].includes(notice.audience)
      && (!notice.department || notice.department === currentUser.department)
    ));
  } else if (currentUser.role === 'FACULTY') {
    const sections = getFacultyNoticeAudiencesFor(currentUser).map((audience) => audience.value);
    filtered = NOTICES.filter((notice) => (
      ['ALL', 'FACULTY', ...sections].includes(notice.audience)
      && (!notice.department || notice.department === currentUser.department)
    ));
  }

  return filtered;
};

const getFacultyNoticeAudiencesFor = (faculty) => {
  const hasOfferings = SUBJECTS.some((subject) => subject.facultyId === faculty.id);
  if (!hasOfferings) return [];

  return [...new Set(USERS
    .filter((user) => user.role === 'STUDENT' && user.department === faculty.department)
    .map((student) => student.section))]
    .sort()
    .map((section) => ({
      value: `SECTION ${section}`,
      label: `${faculty.department} · Section ${section}`
    }));
};

export const getFacultyNoticeAudiences = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'FACULTY') {
    throw new Error('Unauthorized: Faculty session required.');
  }
  return getFacultyNoticeAudiencesFor(currentUser);
};

export const publishFacultyNotice = async ({ title, body, audience }) => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'FACULTY') {
    throw new Error('Unauthorized: Faculty session required.');
  }
  if (!(title || '').trim()) throw new Error('Notice title is required.');
  if (!(body || '').trim()) throw new Error('Notice body is required.');

  const allowedAudiences = getFacultyNoticeAudiencesFor(currentUser);
  if (!allowedAudiences.some((option) => option.value === audience)) {
    throw new Error('You can publish notices to your own sections only.');
  }

  const notice = {
    id: `not-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: title.trim(),
    content: body.trim(),
    audience,
    category: 'DEPARTMENT',
    publishedDate: new Date().toISOString().slice(0, 10),
    publishedBy: currentUser.name,
    priority: 'MEDIUM',
    department: currentUser.department
  };
  NOTICES.unshift(notice);
  return notice;
};

export const getAllNotices = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    throw new Error('Unauthorized: Admin privilege required.');
  }
  return NOTICES;
};

const requireAdmin = () => {
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    throw new Error('Unauthorized: Admin privilege required.');
  }
  return currentUser;
};

const validateAdminNotice = ({ title, content, audience }) => {
  if (!(title || '').trim()) throw new Error('Notice title is required.');
  if (!(content || '').trim()) throw new Error('Notice content is required.');
  if (!['ALL', 'STUDENTS', 'FACULTY', 'SECTION A'].includes(audience)) {
    throw new Error('Choose a valid notice audience.');
  }
};

export const saveAdminNotice = async (noticeId, { title, content, audience }) => {
  await delay();
  const currentUser = requireAdmin();
  validateAdminNotice({ title, content, audience });
  const cleanTitle = title.trim();
  const cleanContent = content.trim();
  if (noticeId) {
    const notice = NOTICES.find((item) => item.id === noticeId);
    if (!notice) throw new Error('Notice not found.');
    Object.assign(notice, { title: cleanTitle, content: cleanContent, audience });
    return notice;
  }

  const notice = {
    id: `not-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: cleanTitle,
    content: cleanContent,
    audience,
    category: 'GENERAL',
    publishedDate: new Date().toISOString().slice(0, 10),
    publishedBy: currentUser.name,
    priority: 'MEDIUM'
  };
  NOTICES.unshift(notice);
  return notice;
};

export const deleteAdminNotice = async (noticeId) => {
  await delay();
  requireAdmin();
  const index = NOTICES.findIndex((notice) => notice.id === noticeId);
  if (index < 0) throw new Error('Notice not found.');
  return NOTICES.splice(index, 1)[0];
};
