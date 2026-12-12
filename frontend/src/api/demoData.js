import { post } from './http';

export const resetDemoData = () => post('/api/admin/demo/reset');
