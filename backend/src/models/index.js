import User from './User.js';
import Task from './Task.js';

User.hasMany(Task, { foreignKey: 'user_id', as: 'tasks', onDelete: 'CASCADE' });
Task.belongsTo(User, { foreignKey: 'user_id', as: 'owner' });
User.hasMany(Task, { foreignKey: 'assigned_by', as: 'assignedTasks' });
Task.belongsTo(User, { foreignKey: 'assigned_by', as: 'assigner' });

export { User, Task };
