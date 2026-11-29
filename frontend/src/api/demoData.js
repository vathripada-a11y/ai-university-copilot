import { getCurrentUser } from './auth';
import { resetAssignmentSubmissions } from './assignments';
import { resetMockDatabase } from '../mock/db';

const delay = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));

export const resetDemoData = async () => {
  await delay();
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    throw new Error('Unauthorized: Admin privilege required.');
  }

  resetMockDatabase();
  resetAssignmentSubmissions();
  return { success: true };
};
