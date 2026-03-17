# Smart Work Manager Application

Full-stack Smart Work Manager built with React, Express.js (REST API), and MySQL/PostgreSQL support via Sequelize.

## Project Structure

- `frontend`: React application (Vite)
- `backend`: Express.js REST API with authentication and task management

## Implemented Features

- User registration and login (`/api/auth/register`, `/api/auth/login`)
- JWT-based protected task routes
- Create, edit, delete, and complete tasks
- Dashboard with total/completed/pending/recent tasks
- Pages: Login, Registration, Dashboard, Tasks
- Admin module with role-based access and monitoring
- Dark/Light mode toggle across the app

## Admin Module

- Admin-only frontend page: `/admin`
- Admin API endpoints:
	- `GET /api/admin/activity` (system totals)
	- `GET /api/admin/users` (list users)
	- `PUT /api/admin/users/:id/role` (promote/demote users)
	- `PUT /api/admin/users/:id/status` (activate/deactivate users)
	- `DELETE /api/admin/users/:id` (delete user accounts)
	- `GET /api/admin/tasks` (view all tasks)
	- `DELETE /api/admin/tasks/:id` (delete inappropriate tasks)

### Creating an Admin Account

When registering, send `role: "admin"` and `adminSecret` that matches `ADMIN_SECRET` in backend env.
If secret is missing or invalid, account is created as normal `user`.

## Roles and Responsibilities

### User Role

The user is responsible for creating, managing, updating, and tracking personal tasks within the system.

User actions:
- Register account
- Login and logout
- Create, view, edit, and delete own tasks
- Mark tasks as completed
- Track progress from dashboard

### Admin Role

The admin is responsible for managing the system, monitoring users, and ensuring the application functions correctly.

Admin actions:
- View all users
- Promote/demote user roles
- Activate/deactivate user accounts
- Delete user accounts
- View all tasks in system
- Delete invalid/inappropriate tasks
- Monitor system activity

## Backend Setup

1. Copy `backend/.env.example` to `backend/.env`
2. Configure database and JWT values
3. Run:

```bash
npm install --prefix backend
npm run dev --prefix backend
```

The API runs on `http://localhost:5000` by default.

## Frontend Setup

1. Copy `frontend/.env.example` to `frontend/.env`
2. Run:

```bash
npm install --prefix frontend
npm run dev --prefix frontend
```

The app runs on `http://localhost:5173` by default.

## Root Commands

```bash
npm run install:all
npm run dev:backend
npm run dev:frontend
npm run build:frontend
```

## Database Notes

The backend supports `postgres` or `mysql` by setting `DB_DIALECT` in `backend/.env`.

Tables created through Sequelize sync:
- `users`
- `tasks`

## Security Implemented

- Password hashing with bcrypt
- JWT authentication
- Protected task endpoints
- Role-based admin route protection
- Environment variable-based secret management
