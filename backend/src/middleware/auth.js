import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

function normalizeRole(role) {
  return role === 'user' ? 'member' : role;
}

export async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id);

    if (!user || !user.isActive) {
      return res.status(403).json({ message: 'Account is inactive or unavailable' });
    }

    if (user.approvalStatus && user.approvalStatus !== 'approved') {
      return res.status(403).json({ message: 'Account approval is required before access is granted' });
    }

    req.user = {
      id: user.id,
      role: normalizeRole(user.role),
      email: user.email,
      approvalStatus: user.approvalStatus,
      isActive: user.isActive
    };
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid token' });
  }
}

export function adminMiddleware(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }

  return next();
}

export function managementMiddleware(req, res, next) {
  if (!['admin', 'manager'].includes(req.user?.role)) {
    return res.status(403).json({ message: 'Manager or admin access required' });
  }

  return next();
}
