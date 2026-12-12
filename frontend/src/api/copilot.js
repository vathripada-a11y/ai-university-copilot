import { get, post } from './http';

export const askCopilot = async (question) => {
  const cleanQuestion = typeof question === 'string' ? question.trim() : '';

  if (!cleanQuestion) {
    return { answer: 'Enter a question for Copilot.', toolUsed: null, status: 'UNKNOWN' };
  }
  if (cleanQuestion.length > 500) {
    return {
      answer: 'Keep your question under 500 characters.',
      toolUsed: null,
      status: 'UNKNOWN'
    };
  }

  try {
    return await post('/api/copilot/ask', { question: cleanQuestion });
  } catch {
    return {
      answer: 'Campus data is temporarily unavailable. Please try again later.',
      toolUsed: null,
      status: 'UNKNOWN'
    };
  }
};

export const getAdminCopilotLogs = () => get('/api/admin/copilot/logs');
