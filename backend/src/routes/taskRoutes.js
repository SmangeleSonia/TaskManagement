import { Router } from 'express';
import {
  assignTaskToMember,
  createTask,
  deleteTask,
  getAssignableMembers,
  getManagerOverview,
  getTaskNotifications,
  getTaskReminders,
  getTasks,
  updateTask
} from '../controllers/taskController.js';
import { authMiddleware, managementMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);
router.get('/', getTasks);
router.get('/manager-overview', managementMiddleware, getManagerOverview);
router.get('/notifications', getTaskNotifications);
router.get('/reminders', getTaskReminders);
router.get('/assignable-members', managementMiddleware, getAssignableMembers);
router.post('/assign', managementMiddleware, assignTaskToMember);
router.post('/', createTask);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);

export default router;
