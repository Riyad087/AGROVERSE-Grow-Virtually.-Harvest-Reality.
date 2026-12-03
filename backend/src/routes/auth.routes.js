const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { AppError, asyncHandler } = require('../utils/errors');
const { logAudit, createNotification } = require('../utils/audit');

const router = express.Router();

const registerSchema = z.object({
  full_name: z.string().min(2).max(120),
  email: z.string().email().max(191),
  password: z.string().min(6).max(100),
  phone: z.string().min(6).max(30).optional().or(z.literal('')),
  address: z.string().max(300).optional().or(z.literal('')),
  division: z.string().max(80).optional().default('Dhaka'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const profileSchema = z.object({
  full_name: z.string().min(2).max(120).optional(),
  phone: z.string().max(30).optional(),
  address: z.string().max(300).optional(),
  division: z.string().max(80).optional(),
});

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { full_name, email, password, phone, address, division } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existing.length) {
      throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await withTransaction(async (conn) => {
      const [[roleRow]] = await conn.query("SELECT id, name, display_name FROM roles WHERE name = 'customer'");
      if (!roleRow) throw new AppError('Customer role is not initialized', 500);

      const [userRes] = await conn.query(
        `INSERT INTO users (role_id, full_name, email, phone, password_hash, address, division)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [roleRow.id, full_name.trim(), normalizedEmail, phone || null, passwordHash, address || null, division || 'Dhaka']
      );

      const userId = userRes.insertId;
      await conn.query('INSERT INTO wallets (user_id, available_balance_bdt) VALUES (?, 0.00)', [userId]);
      await conn.query(
        `INSERT INTO game_profiles (user_id, xp, level, level_title) VALUES (?, 50, 1, 'Beginner Farmer')`,
        [userId]
      );

      await createNotification(
        {
          userId,
          type: 'welcome',
          title: 'Welcome to AgroVerse!',
          message: 'Your account is active. Browse farms, reserve a real plot, and start growing virtually & physically.',
          link: '/farms',
        },
        conn
      );

      await logAudit(
        {
          actorId: userId,
          actorRole: 'customer',
          action: 'USER_REGISTERED',
          entityType: 'user',
          entityId: userId,
          details: { email: normalizedEmail },
          ip: req.ip,
        },
        conn
      );

      return {
        id: userId,
        full_name: full_name.trim(),
        email: normalizedEmail,
        phone: phone || null,
        address: address || null,
        division: division || 'Dhaka',
        role: roleRow.name,
        role_display: roleRow.display_name,
        is_verified_seller: 0,
      };
    });

    const token = signToken(user);
    res.status(201).json({ success: true, token, user });
  })
);

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const email = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const rows = await query(
      `SELECT u.*, r.name AS role, r.display_name AS role_display
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.email = ?`,
      [email]
    );
    if (!rows.length) throw new AppError('Invalid email or password', 401);

    const record = rows[0];
    if (record.status !== 'active') throw new AppError('Account is suspended or pending', 403);

    const valid = await bcrypt.compare(password, record.password_hash);
    if (!valid) throw new AppError('Invalid email or password', 401);

    await query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [record.id]);
    await logAudit({
      actorId: record.id,
      actorRole: record.role,
      action: 'USER_LOGIN',
      entityType: 'user',
      entityId: record.id,
      ip: req.ip,
    });

    const user = {
      id: record.id,
      full_name: record.full_name,
      email: record.email,
      phone: record.phone,
      address: record.address,
      division: record.division,
      avatar_url: record.avatar_url,
      role: record.role,
      role_display: record.role_display,
      is_verified_seller: record.is_verified_seller,
    };

    const token = signToken(user);
    res.json({ success: true, token, user });
  })
);

router.post(
  '/logout',
  authenticate,
  asyncHandler(async (req, res) => {
    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'USER_LOGOUT',
      entityType: 'user',
      entityId: req.user.id,
      ip: req.ip,
    });
    res.json({ success: true, message: 'Logged out successfully' });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const [wallet] = await query('SELECT * FROM wallets WHERE user_id = ?', [req.user.id]);
    const [gameProfile] = await query('SELECT * FROM game_profiles WHERE user_id = ?', [req.user.id]);
    const [unread] = await query(
      'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0',
      [req.user.id]
    );
    const permissions = await query(
      `SELECT p.code FROM permissions p
       JOIN role_permissions rp ON rp.permission_id = p.id
       JOIN roles r ON r.id = rp.role_id
       WHERE r.name = ?`,
      [req.user.role]
    );

    res.json({
      success: true,
      user: req.user,
      wallet: wallet || null,
      gameProfile: gameProfile || null,
      unreadNotifications: unread?.count || 0,
      permissions: permissions.map((p) => p.code),
    });
  })
);

router.put(
  '/profile',
  authenticate,
  validate(profileSchema),
  asyncHandler(async (req, res) => {
    const { full_name, phone, address, division } = req.body;
    await query(
      `UPDATE users
       SET full_name = COALESCE(?, full_name),
           phone = COALESCE(?, phone),
           address = COALESCE(?, address),
           division = COALESCE(?, division)
       WHERE id = ?`,
      [full_name ?? null, phone ?? null, address ?? null, division ?? null, req.user.id]
    );
    const [updated] = await query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.address, u.division, u.avatar_url,
              u.is_verified_seller, r.name AS role, r.display_name AS role_display
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
      [req.user.id]
    );
    res.json({ success: true, user: updated });
  })
);

module.exports = router;
