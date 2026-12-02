import { ASSIGNMENTS, SUBJECTS, USERS } from '../mock/db';
import { getCurrentUser } from './auth';
import { endOfDayLocal, isBeforeToday } from '../utils/dates';

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));
const studentSubmissions = new Map();

const getEnrolledOfferingIds = (currentUser) => (
  USERS.find((user) => user.id === currentUser.id)?.enrolledOfferingIds
  || currentUser.enrolledOfferingIds
  || []
);

const getAssignmentStudents = (assignment) => USERS.filter((user) => (
  user.role === 'STUDENT'
  && user.enrolledOfferingIds?.includes(assignment.offeringId)
  && (!assignment.section || user.section === assignment.section)
  && (!assignment.department || user.department === assignment.department)
));

const getSeededSubmission = (assignment, student) => {
  const status = student.id === 'stu-1'
    ? assignment.statusForAnanya
    : assignment.statusForRahul;
  if (!['SUBMITTED', 'LATE'].includes(status)) return null;

  const submittedAt = endOfDayLocal(assignment.dueDate);
  if (status === 'LATE') submittedAt.setDate(submittedAt.getDate() + 1);
  submittedAt.setHours(12, 0, 0, 0);
  return {
    status,
    submittedAt: submittedAt.toISOString(),
    text: `Sample submission for ${assignment.title}`,
    fileName: ''
  };
};

const getSubmission = (assignment, student) => (
  studentSubmissions.get(student.id)?.[assignment.id]
  || getSeededSubmission(assignment, student)
);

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
  const enrolledOfferingIds = getEnrolledOfferingIds(currentUser);

  const processed = ASSIGNMENTS.filter((asg) => (
    enrolledOfferingIds.includes(asg.offeringId)
    && (!asg.section || (asg.section === currentUser.section && asg.department === currentUser.department))
  )).map((asg) => {
    let status = 'PENDING';
    if (isAnanya) {
      status = asg.statusForAnanya || (isBeforeToday(asg.dueDate) ? 'OVERDUE' : 'PENDING');
    } else if (isRahul) {
      status = asg.statusForRahul || (isBeforeToday(asg.dueDate) ? 'OVERDUE' : 'PENDING');
    } else {
      status = asg.statusForRahul || (isBeforeToday(asg.dueDate) ? 'OVERDUE' : 'PENDING');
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
      fileName: submission?.fileName || '',
      submittedAt: submission?.submittedAt || null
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
  if (!getEnrolledOfferingIds(currentUser).includes(assignment.offeringId)) {
    throw new Error('You are not enrolled in this offering.');
  }

  if (!(text || '').trim() && !(fileName || '').trim()) {
    throw new Error('Add submission text or a file name before submitting.');
  }

  const submissions = studentSubmissions.get(currentUser.id) || {};
  const existing = submissions[assignmentId];
  if (existing) throw new Error('This assignment has already been submitted.');

  const status = isBeforeToday(assignment.dueDate) ? 'LATE' : 'SUBMITTED';
  submissions[assignmentId] = {
    status,
    text: (text || '').trim(),
    fileName: (fileName || '').trim(),
    submittedAt: new Date().toISOString()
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
    .filter((asg) => SUBJECTS.some((subject) => (
      subject.id === asg.offeringId && subject.facultyId === currentUser.id
    )))
    .map((assignment) => {
      const students = getAssignmentStudents(assignment);
      const submittedCount = students.filter((student) => getSubmission(assignment, student)).length;
      return { ...assignment, submittedCount, totalCount: students.length };
    });

  return {
    assignments: createdByMe,
    totalCreated: createdByMe.length
  };
};

export const getAssignmentSubmissions = async (assignmentId) => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'FACULTY') {
    throw new Error('Unauthorized: Faculty session required.');
  }

  const assignment = ASSIGNMENTS.find((item) => item.id === assignmentId);
  if (!assignment) throw new Error('Assignment not found.');
  const offering = SUBJECTS.find((item) => item.id === assignment.offeringId);
  if (!offering || offering.facultyId !== currentUser.id) {
    throw new Error('You can only view submissions for assignments of your own offerings.');
  }

  const students = getAssignmentStudents(assignment);
  const submissions = [];
  const notSubmitted = [];
  students.forEach((student) => {
    const submission = getSubmission(assignment, student);
    if (submission) {
      submissions.push({
        studentId: student.id,
        name: student.name,
        usn: student.usn,
        submittedAt: submission.submittedAt,
        status: submission.status,
        text: submission.text,
        fileName: submission.fileName
      });
    } else {
      notSubmitted.push({ studentId: student.id, name: student.name, usn: student.usn });
    }
  });

  return {
    assignmentId,
    submittedCount: submissions.length,
    totalCount: students.length,
    onTimeCount: submissions.filter((submission) => submission.status !== 'LATE').length,
    lateCount: submissions.filter((submission) => submission.status === 'LATE').length,
    submissions,
    notSubmitted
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
    offeringId: subject.id,
    facultyId: currentUser.id,
    facultyName: currentUser.name,
    department: currentUser.department,
    section: 'A'
  };
  ASSIGNMENTS.push(assignment);
  return assignment;
};
