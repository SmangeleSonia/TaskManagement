import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import { DataTypes } from 'sequelize';
import app from './app.js';
import sequelize from './config/database.js';
import { User } from './models/index.js';
import './models/index.js';

dotenv.config();

const port = Number(process.env.PORT) || 5000;

async function ensureDefaultAdminAccount() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@gmail.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';

  const existingUser = await User.findOne({ where: { email: adminEmail } });

  if (!existingUser) {
    await User.create({
      name: 'System Admin',
      email: adminEmail,
      cellphoneNumber: '0123456789',
      password: adminPassword,
      role: 'admin',
      approvalStatus: 'approved'
    });
    return;
  }

  if (existingUser.role !== 'admin' || existingUser.approvalStatus !== 'approved') {
    await existingUser.update({ role: 'admin', approvalStatus: 'approved' });
  }
}

async function ensureSchema() {
  await sequelize.sync();

  const queryInterface = sequelize.getQueryInterface();
  const userTable = await queryInterface.describeTable('users');
  const taskTable = await queryInterface.describeTable('tasks');

  if (!taskTable.due_date) {
    await queryInterface.addColumn('tasks', 'due_date', {
      type: DataTypes.DATEONLY,
      allowNull: true
    });
  }

  if (!taskTable.assigned_by) {
    await queryInterface.addColumn('tasks', 'assigned_by', {
      type: DataTypes.INTEGER,
      allowNull: true
    });
  }

  await queryInterface.changeColumn('users', 'role', {
    type: DataTypes.ENUM('user', 'member', 'manager', 'admin'),
    allowNull: false,
    defaultValue: 'member'
  });

  if (!userTable.approval_status) {
    await queryInterface.addColumn('users', 'approval_status', {
      type: DataTypes.ENUM('pending', 'approved', 'declined'),
      allowNull: false,
      defaultValue: 'approved'
    });

    await sequelize.query("UPDATE users SET approval_status = 'approved' WHERE approval_status IS NULL");
  } else {
    await queryInterface.changeColumn('users', 'approval_status', {
      type: DataTypes.ENUM('pending', 'approved', 'declined'),
      allowNull: false,
      defaultValue: 'approved'
    });
  }
}

async function ensureMySqlDatabaseExists() {
  if ((process.env.DB_DIALECT || '').toLowerCase() !== 'mysql') {
    return;
  }

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
  });

  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\``);
  await connection.end();
}

async function startServer() {
  try {
    await sequelize.authenticate();
    await ensureSchema();
    await ensureDefaultAdminAccount();

    app.listen(port, () => {
      console.log(`API server running on port ${port}`);
    });
  } catch (error) {
    const isMissingMySqlDb =
      (process.env.DB_DIALECT || '').toLowerCase() === 'mysql' &&
      (error?.original?.code === 'ER_BAD_DB_ERROR' || error?.parent?.code === 'ER_BAD_DB_ERROR');

    if (isMissingMySqlDb) {
      try {
        await ensureMySqlDatabaseExists();
        await sequelize.authenticate();
        await ensureSchema();
        await ensureDefaultAdminAccount();

        app.listen(port, () => {
          console.log(`API server running on port ${port}`);
        });
        return;
      } catch (bootstrapError) {
        console.error('Failed to create missing MySQL database:', bootstrapError);
        process.exit(1);
      }
    }

    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
