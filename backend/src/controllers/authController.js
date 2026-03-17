import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

const gmailRegex = /^[^\s@]+@gmail\.com$/i;
const cellphoneRegex = /^0\d{9}$/;
const FAILED_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

const failedLoginTracker = new Map();

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }

  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function getAttemptKey(email, ip) {
  return `${email}|${ip}`;
}

function getLockStatus(email, ip) {
  const key = getAttemptKey(email, ip);
  const record = failedLoginTracker.get(key);

  if (!record) {
    return { isLocked: false, retryAfter: 0 };
  }

  const now = Date.now();
  if (record.lockUntil && record.lockUntil > now) {
    return {
      isLocked: true,
      retryAfter: Math.max(1, Math.ceil((record.lockUntil - now) / 1000))
    };
  }

  if (record.lockUntil && record.lockUntil <= now) {
    failedLoginTracker.delete(key);
  }

  return { isLocked: false, retryAfter: 0 };
}

function recordFailedAttempt(email, ip) {
  const now = Date.now();
  const key = getAttemptKey(email, ip);
  const existing = failedLoginTracker.get(key);

  if (!existing || now - existing.firstAttemptAt > FAILED_WINDOW_MS) {
    failedLoginTracker.set(key, { count: 1, firstAttemptAt: now, lockUntil: 0 });
    return;
  }

  const nextCount = existing.count + 1;
  const lockUntil = nextCount >= MAX_FAILED_ATTEMPTS ? now + LOCK_MS : 0;
  failedLoginTracker.set(key, {
    count: nextCount,
    firstAttemptAt: existing.firstAttemptAt,
    lockUntil
  });
}

function clearFailedAttempts(email, ip) {
  failedLoginTracker.delete(getAttemptKey(email, ip));
}

function normalizeRole(role) {
  return role === 'user' ? 'member' : role;
}

function createToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}

export async function register(req, res) {
  try {
    const { name, email, password, cellphoneNumber, role, adminSecret } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedCellphone = String(cellphoneNumber || '').trim();

    if (!name || !normalizedEmail || !password || !normalizedCellphone) {
      return res.status(400).json({ message: 'name, email, password, and cellphoneNumber are required' });
    }

    if (!gmailRegex.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Email must be a valid @gmail.com address' });
    }

    if (!cellphoneRegex.test(normalizedCellphone)) {
      return res.status(400).json({ message: 'Cellphone number must be 10 digits and start with 0' });
    }

    const existingUser = await User.findOne({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(409).json({ message: 'Email is already in use' });
    }

    const requestedRole = role === 'manager' ? 'manager' : 'member';
    const nextRole = role === 'admin' && adminSecret === process.env.ADMIN_SECRET ? 'admin' : requestedRole;
    const approvalStatus = nextRole === 'admin' ? 'approved' : 'pending';

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      cellphoneNumber: normalizedCellphone,
      role: nextRole,
      approvalStatus
    });

    const responseUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      cellphoneNumber: user.cellphoneNumber,
      role: normalizeRole(user.role),
      approvalStatus: user.approvalStatus,
      isActive: user.isActive
    };

    if (nextRole === 'admin') {
      const token = createToken(user);
      return res.status(201).json({ token, user: responseUser });
    }

    return res.status(201).json({
      message: 'Registration submitted successfully. Await administrator approval before signing in.',
      user: responseUser
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to register user' });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const clientIp = getClientIp(req);

    if (!normalizedEmail || !password) {
      return res.status(400).json({ message: 'email and password are required' });
    }

    const lockStatus = getLockStatus(normalizedEmail, clientIp);
    if (lockStatus.isLocked) {
      res.set('Retry-After', String(lockStatus.retryAfter));
      return res.status(429).json({ message: 'Too many failed logins. Try again shortly.' });
    }

    const user = await User.findOne({ where: { email: normalizedEmail } });
    if (!user) {
      recordFailedAttempt(normalizedEmail, clientIp);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.validatePassword(password);
    if (!isMatch) {
      recordFailedAttempt(normalizedEmail, clientIp);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    clearFailedAttempts(normalizedEmail, clientIp);

    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is deactivated. Contact admin support.' });
    }

    if (user.approvalStatus === 'pending') {
      return res.status(403).json({ message: 'Your account is awaiting administrator approval.' });
    }

    if (user.approvalStatus === 'declined') {
      return res.status(403).json({ message: 'Your account request was declined. Contact admin support.' });
    }

    const token = createToken(user);

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        cellphoneNumber: user.cellphoneNumber,
        role: normalizeRole(user.role),
        approvalStatus: user.approvalStatus,
        isActive: user.isActive
      }
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to login' });
  }
}

export async function forgotPassword(req, res) {
  try {
    const normalizedEmail = String(req.body?.email || '').trim().toLowerCase();

    if (!normalizedEmail || !gmailRegex.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please provide a valid @gmail.com email address.' });
    }

    await User.findOne({ where: { email: normalizedEmail } });

    return res.status(200).json({
      message: 'If that email exists, password reset instructions have been sent.'
    });
  } catch {
    return res.status(500).json({ message: 'Failed to process password reset request' });
  }
}

export async function getCurrentUser(req, res) {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'name', 'email', 'cellphoneNumber', 'role', 'isActive']
    });

    if (!user || !user.isActive) {
      return res.status(404).json({ message: 'User not found or inactive' });
    }

    return res.status(200).json({
      id: user.id,
      name: user.name,
      email: user.email,
      cellphoneNumber: user.cellphoneNumber,
      role: normalizeRole(user.role),
      approvalStatus: user.approvalStatus,
      isActive: user.isActive
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch current user' });
  }
}
