import { Task, User } from '../models/index.js';

function normalizeRole(role) {
  return role === 'user' ? 'member' : role;
}

export async function getUsers(req, res) {
  try {
    const users = await User.findAll({
      attributes: ['id', 'name', 'email', 'cellphoneNumber', 'role', 'approvalStatus', 'isActive', 'created_at'],
      order: [['created_at', 'DESC']]
    });

    return res.status(200).json(users.map((user) => ({
      ...user.toJSON(),
      role: normalizeRole(user.role)
    })));
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch users', error: error.message });
  }
}

export async function updateUserRole(req, res) {
  try {
    const { role } = req.body;

    if (!['member', 'manager', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'role must be member, manager, or admin' });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await user.update({ role });

    return res.status(200).json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: normalizeRole(user.role),
      isActive: user.isActive
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update user role', error: error.message });
  }
}

export async function updateUserStatus(req, res) {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ message: 'isActive must be boolean' });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (Number(user.id) === Number(req.user.id) && !isActive) {
      return res.status(400).json({ message: 'Admin cannot deactivate own account' });
    }

    await user.update({ isActive });

    return res.status(200).json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: normalizeRole(user.role),
      approvalStatus: user.approvalStatus,
      isActive: user.isActive
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update user status', error: error.message });
  }
}

export async function updateUserApproval(req, res) {
  try {
    const { approvalStatus } = req.body;

    if (!['approved', 'declined', 'pending'].includes(approvalStatus)) {
      return res.status(400).json({ message: 'approvalStatus must be pending, approved, or declined' });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Administrator approval status cannot be changed here' });
    }

    await user.update({ approvalStatus });

    return res.status(200).json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: normalizeRole(user.role),
      approvalStatus: user.approvalStatus,
      isActive: user.isActive
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update approval status', error: error.message });
  }
}

export async function deleteUser(req, res) {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (Number(user.id) === Number(req.user.id)) {
      return res.status(400).json({ message: 'Admin cannot delete own account' });
    }

    await user.destroy();

    return res.status(200).json({ message: 'User deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete user', error: error.message });
  }
}

export async function getAllTasks(req, res) {
  try {
    const tasks = await Task.findAll({
      include: [
        { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'assigner', attributes: ['id', 'name', 'email'] }
      ],
      order: [['created_at', 'DESC']]
    });

    return res.status(200).json(tasks);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch all tasks', error: error.message });
  }
}

export async function assignTaskToMember(req, res) {
  try {
    const {
      title,
      description,
      dueDate,
      userId
    } = req.body;

    if (!title || !userId) {
      return res.status(400).json({ message: 'title and userId are required' });
    }

    if (dueDate && Number.isNaN(new Date(dueDate).getTime())) {
      return res.status(400).json({ message: 'dueDate must be a valid date' });
    }

    const targetUser = await User.findByPk(userId);
    if (!targetUser) {
      return res.status(404).json({ message: 'Target user not found' });
    }

    if (!targetUser.isActive) {
      return res.status(400).json({ message: 'Cannot assign tasks to inactive user' });
    }

    if (!['user', 'member'].includes(targetUser.role)) {
      return res.status(400).json({ message: 'Task assignment is only available for member accounts' });
    }

    const task = await Task.create({
      title,
      description: description || '',
      dueDate: dueDate || null,
      status: 'Pending',
      user_id: Number(userId),
      assignedBy: req.user.id
    });

    const taskWithRelations = await Task.findByPk(task.id, {
      include: [
        { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'assigner', attributes: ['id', 'name', 'email'] }
      ]
    });

    return res.status(201).json(taskWithRelations);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to assign task', error: error.message });
  }
}

export async function deleteTaskByAdmin(req, res) {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    await task.destroy();

    return res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete task', error: error.message });
  }
}

export async function getSystemActivity(req, res) {
  try {
    const totalUsers = await User.count();
    const activeUsers = await User.count({ where: { isActive: true } });
    const inactiveUsers = totalUsers - activeUsers;
    const totalTasks = await Task.count();
    const completedTasks = await Task.count({ where: { status: 'Completed' } });
    const pendingTasks = totalTasks - completedTasks;

    return res.status(200).json({
      totalUsers,
      activeUsers,
      inactiveUsers,
      pendingApprovals: await User.count({ where: { approvalStatus: 'pending' } }),
      totalTasks,
      completedTasks,
      pendingTasks
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch activity', error: error.message });
  }
}
