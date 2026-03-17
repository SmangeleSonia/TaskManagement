import { Router } from 'express';
import {
  assignTaskToMember,
  deleteTaskByAdmin,
  deleteUser,
  getAllTasks,
  getSystemActivity,
  getUsers,
  updateUserApproval,
  updateUserStatus,
  updateUserRole
} from '../controllers/adminController.js';
import { adminMiddleware, authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware, adminMiddleware);
router.get('/users', getUsers);
router.put('/users/:id/role', updateUserRole);
router.put('/users/:id/approval', updateUserApproval);
router.put('/users/:id/status', updateUserStatus);
router.delete('/users/:id', deleteUser);
router.get('/tasks', getAllTasks);
router.post('/tasks/assign', assignTaskToMember);
router.delete('/tasks/:id', deleteTaskByAdmin);
router.get('/activity', getSystemActivity);

export default router;
