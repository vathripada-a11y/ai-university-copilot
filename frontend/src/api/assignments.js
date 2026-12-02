import { ASSIGNMENTS, SUBJECTS, USERS } from '../mock/db';
import { getCurrentUser } from './auth';
import { endOfDayLocal, isBeforeToday, todayISO } from '../utils/dates';

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));
const studentSubmissions = new Map();

export const resetAssignmentSubmissions = () => {
  studentSubmissions.clear();
};

export const getMyAssignments = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'STUDENT') {
    throw new Error('Unauthorized: Student session required.');
  }

  const isAnanya = currentUser.id === 'stu-1' || currentUser.email === 'student1@demo.edu';
  const isRahul = currentUser.id === 'stu-2' || currentUser.email === 'student2@demo.edu';
  const submissions = studentSubmissions.get(currentUser.id) || {};

  const today = todayISO();
  const processed = ASSIGNMENTS.filter((asg) => (
    !asg.section || (asg.section === currentUser.section && asg.department === currentUser.department)
  )).map((asg) => {
    let status = 'PENDING';
    if (isAnanya) {
      status = asg.statusForAnanya || (asg.dueDate < today ? 'OVERDUE' : 'PENDING');
    } else if (isRahul) {
      status = asg.statusForRahul || (asg.dueDate < today ? 'OVERDUE' : 'PENDING');
    } else {
      status = asg.statusForRahul || (asg.dueDate < today ? 'OVERDUE' : 'PENDING');
    }

    const submission = submissions[asg.id];

    return {
      id: asg.id,
      title: asg.title,
      subject: asg.subject,
      code: asg.code,
      description: asg.description,
      dueDate: asg.dueDate,
      totalMarks: asg.totalMarks,
      facultyName: asg.facultyName,
      status: submission?.status || status,
      submissionText: submission?.text || '',
      fileName: submission?.fileName || ''
    };
  });

  const pendingCount = processed.filter((a) => a.status === 'PENDING').length;
  const overdueCount = processed.filter((a) => a.status === 'OVERDUE').length;
  const submittedCount = processed.filter((a) => ['SUBMITTED', 'LATE'].includes(a.status)).length;

  return {
    assignments: processed,
    pendingCount,
    overdueCount,
    submittedCount,
    totalCount: processed.length
  };
};

export const submitAssignment = async (assignmentId, { text, fileName } = {}) => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'STUDENT') {
    throw new Error('Unauthorized: Student session required.');
  }

  const assignment = ASSIGNMENTS.find((item) => item.id === assignmentId);
  if (!assignment) throw new Error('Assignment not found.');

  if (!(text || '').trim() && !(fileName || '').trim()) {
    throw new Error('Add submission text or a file name before submitting.');
  }

  const submissions = studentSubmissions.get(currentUser.id) || {};
  const existing = submissions[assignmentId];
  if (existing) throw new Error('This assignment has already been submitted.');

  const today = todayISO();
  const status = assignment.dueDate < today ? 'LATE' : 'SUBMITTED';
  submissions[assignmentId] = {
    status,
    text: (text || '').trim(),
    fileName: (fileName || '').trim()
  };
  studentSubmissions.set(currentUser.id, submissions);

  return { id: assignmentId, status };
};

export const getFacultyAssignments = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'FACULTY') {
    throw new Error('Unauthorized: Faculty session required.');
  }

  const createdByMe = ASSIGNMENTS
    .filter((asg) => asg.facultyId === currentUser.id)
    .map((assignment) => {
      const students = USERS.filter((user) => (
        user.role === 'STUDENT' && user.department === currentUser.department
        && (!assignment.section || user.section === assignment.section)
      ));
      const submittedCount = students.filter((student) => {
        if (student.id === 'stu-1') return ['SUBMITTED', 'LATE'].includes(assignment.statusForAnanya);
        return ['SUBMITTED', 'LATE'].includes(assignment.statusForRahul);
      }).length;
      return { ...assignment, submittedCount, totalCount: students.length };
    });

  return {
    assignments: createdByMe,
    totalCreated: createdByMe.length
  };
};

export const createFacultyAssignment = async ({ subjectId, title, description, deadline }) => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'FACULTY') {
    throw new Error('Unauthorized: Faculty session required.');
  }

  if (!(subjectId || '').trim()) throw new Error('Offering is required.');
  const subject = SUBJECTS.find((item) => item.id === subjectId && item.facultyId === currentUser.id);
  if (!subject) throw new Error('You are not assigned to this course.');
  if (!(title || '').trim()) throw new Error('Assignment title is required.');
  if (!deadline) throw new Error('Deadline is required.');
  const parsedDeadline = endOfDayLocal(deadline);
  if (Number.isNaN(parsedDeadline.getTime())) {
    throw new Error('Choose a valid deadline.');
  }
  if (isBeforeToday(deadline)) {
    throw new Error('Deadline cannot be in the past');
  }

  const assignment = {
    id: `asg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    subject: subject.name,
    code: subject.code,
    title: title.trim(),
    description: (description || '').trim(),
    dueDate: deadline,
    totalMarks: 0,
    facultyId: currentUser.id,
    facultyName: currentUser.name,
    department: currentUser.department,
    section: 'A'
  };
  ASSIGNMENTS.push(assignment);
  return assignment;
};
