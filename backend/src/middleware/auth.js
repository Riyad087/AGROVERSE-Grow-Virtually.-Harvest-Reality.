const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { AppError } = require('../utils/errors');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401);
    }
    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const rows = await query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.address, u.division, u.avatar_url,
              u.status, u.is_verified_seller, r.name AS role, r.display_name AS role_display
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = ?`,
      [decoded.id]
    );

    if (!rows.length) throw new AppError('User account not found', 401);
    const user = rows[0];
    if (user.status !== 'active') throw new AppError('Account is suspended or inactive', 403);

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AppError('Invalid or expired session token', 401));
    }
    next(err);
  }
}

async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return next();
  return authenticate(req, res, next);
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Authentication required', 401));
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Insufficient role permissions for this action', 403));
    }
    next();
  };
}

module.exports = { authenticate, optionalAuth, requireRole };
