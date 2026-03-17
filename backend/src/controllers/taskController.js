import { Op } from 'sequelize';
import { Task, User } from '../models/index.js';

function normalizeRole(role) {
  return role === 'user' ? 'member' : role;
}

export async function getTasks(req, res) {
  try {
    const tasks = await Task.findAll({
      where: { user_id: req.user.id },
      include: [
        { model: User, as: 'assigner', attributes: ['id', 'name', 'email'] }
      ],
      order: [['created_at', 'DESC']]
    });

    return res.status(200).json(tasks);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to retrieve tasks', error: error.message });
  }
}

export async function createTask(req, res) {
  try {
    const { title, description, dueDate } = req.body;

    if (!title) {
      return res.status(400).json({ message: 'title is required' });
    }

    if (dueDate && Number.isNaN(new Date(dueDate).getTime())) {
      return res.status(400).json({ message: 'dueDate must be a valid date' });
    }

    const task = await Task.create({
      title,
      description: description || '',
      dueDate: dueDate || null,
      user_id: req.user.id,
      status: 'Pending'
    });

    return res.status(201).json(task);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create task', error: error.message });
  }
}

export async function updateTask(req, res) {
  try {
    const task = await Task.findOne({ where: { id: req.params.id, user_id: req.user.id } });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const { title, description, status, dueDate } = req.body;

    if (dueDate && Number.isNaN(new Date(dueDate).getTime())) {
      return res.status(400).json({ message: 'dueDate must be a valid date' });
    }

    await task.update({
      title: title ?? task.title,
      description: description ?? task.description,
      status: status ?? task.status,
      dueDate: dueDate === '' ? null : (dueDate ?? task.dueDate)
    });

    return res.status(200).json(task);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update task', error: error.message });
  }
}

export async function deleteTask(req, res) {
  try {
    const task = await Task.findOne({ where: { id: req.params.id, user_id: req.user.id } });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    await task.destroy();

    return res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete task', error: error.message });
  }
}

export async function getTaskReminders(req, res) {
  try {
    const today = new Date();
    const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const sevenDaysAhead = new Date(todayDate);
    sevenDaysAhead.setDate(todayDate.getDate() + 7);

    const tasks = await Task.findAll({
      where: {
        user_id: req.user.id,
        status: 'Pending',
        dueDate: {
          [Op.ne]: null
        }
      },
      include: [
        { model: User, as: 'assigner', attributes: ['id', 'name', 'email'] }
      ],
      order: [['dueDate', 'ASC']]
    });

    const overdue = [];
    const upcoming = [];

    tasks.forEach((task) => {
      const dueDate = new Date(task.dueDate);
      const normalizedDueDate = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());

      if (normalizedDueDate < todayDate) {
        overdue.push(task);
        return;
      }

      if (normalizedDueDate <= sevenDaysAhead) {
        upcoming.push(task);
      }
    });

    return res.status(200).json({ overdue, upcoming });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch reminders', error: error.message });
  }
}

export async function getTaskNotifications(req, res) {
  try {
    const now = new Date();
    const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const threeDaysAhead = new Date(todayDate);
    threeDaysAhead.setDate(todayDate.getDate() + 3);

    const assignedTasks = await Task.findAll({
      where: {
        user_id: req.user.id,
        assignedBy: {
          [Op.ne]: null
        },
        status: 'Pending'
      },
      include: [
        { model: User, as: 'assigner', attributes: ['id', 'name', 'email'] }
      ],
      order: [['created_at', 'DESC']]
    });

    const notifications = assignedTasks.map((task) => {
      const dueDateValue = task.dueDate ? new Date(task.dueDate) : null;
      const normalizedDueDate = dueDateValue
        ? new Date(dueDateValue.getFullYear(), dueDateValue.getMonth(), dueDateValue.getDate())
        : null;

      let urgency = 'info';
      if (normalizedDueDate) {
        if (normalizedDueDate < todayDate) {
          urgency = 'overdue';
        } else if (normalizedDueDate <= threeDaysAhead) {
          urgency = 'soon';
        }
      }

      return {
        id: task.id,
        title: task.title,
        description: task.description,
        dueDate: task.dueDate,
        status: task.status,
        assigner: task.assigner,
        urgency,
        createdAt: task.createdAt
      };
    });

    return res.status(200).json({ notifications });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch notifications', error: error.message });
  }
}

export async function getManagerOverview(req, res) {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const threeDaysAhead = new Date(today);
    threeDaysAhead.setDate(today.getDate() + 3);

    const [assignedTasks, members] = await Promise.all([
      Task.findAll({
        where: { assignedBy: req.user.id },
        include: [
          { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
          { model: User, as: 'assigner', attributes: ['id', 'name', 'email'] }
        ],
        order: [['created_at', 'DESC']]
      }),
      User.findAll({
        where: {
          isActive: true,
          role: {
            [Op.in]: ['user', 'member']
          }
        },
        attributes: ['id', 'name', 'email'],
        order: [['name', 'ASC']]
      })
    ]);

    const summary = {
      teamMembers: members.length,
      assigned: assignedTasks.length,
      inFlight: 0,
      completed: 0,
      overdue: 0,
      dueSoon: 0
    };

    const teamMembers = members.map((member) => {
      const memberAssignments = assignedTasks.filter((task) => task.user_id === member.id);
      const memberSummary = {
        id: member.id,
        name: member.name,
        email: member.email,
        total: memberAssignments.length,
        pending: 0,
        completed: 0,
        overdue: 0
      };

      memberAssignments.forEach((task) => {
        const dueDate = task.dueDate ? new Date(`${task.dueDate}T00:00:00`) : null;
        const isOverdue = task.status === 'Pending' && dueDate && dueDate < today;

        if (task.status === 'Completed') {
          memberSummary.completed += 1;
        } else {
          memberSummary.pending += 1;
        }

        if (isOverdue) {
          memberSummary.overdue += 1;
        }
      });

      return memberSummary;
    });

    const attentionItems = [];

    assignedTasks.forEach((task) => {
      const dueDate = task.dueDate ? new Date(`${task.dueDate}T00:00:00`) : null;
      const isOverdue = task.status === 'Pending' && dueDate && dueDate < today;
      const isDueSoon = task.status === 'Pending' && dueDate && dueDate >= today && dueDate <= threeDaysAhead;

      if (task.status === 'Completed') {
        summary.completed += 1;
      } else {
        summary.inFlight += 1;
      }

      if (isOverdue) {
        summary.overdue += 1;
      }

      if (isDueSoon) {
        summary.dueSoon += 1;
      }

      if (isOverdue || isDueSoon) {
        attentionItems.push({
          id: task.id,
          title: task.title,
          status: task.status,
          dueDate: task.dueDate,
          owner: task.owner,
          urgency: isOverdue ? 'overdue' : 'soon'
        });
      }
    });

    return res.status(200).json({
      summary,
      teamMembers,
      recentAssignments: assignedTasks.slice(0, 8),
      attentionItems: attentionItems
        .sort((a, b) => new Date(`${a.dueDate}T00:00:00`) - new Date(`${b.dueDate}T00:00:00`))
        .slice(0, 8)
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load manager overview', error: error.message });
  }
}

export async function getAssignableMembers(req, res) {
  try {
    const members = await User.findAll({
      where: {
        isActive: true,
        role: {
          [Op.in]: ['user', 'member']
        }
      },
      attributes: ['id', 'name', 'email', 'role'],
      order: [['name', 'ASC']]
    });

    return res.status(200).json(members.map((member) => ({
      ...member.toJSON(),
      role: normalizeRole(member.role)
    })));
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch assignable members', error: error.message });
  }
}

export async function assignTaskToMember(req, res) {
  try {
    const { title, description, dueDate, userId } = req.body;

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
