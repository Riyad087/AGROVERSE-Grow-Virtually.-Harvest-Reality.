const express = require('express');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../utils/errors');
const { LEVELS, ensureGameProfile } = require('../utils/gamification');

const router = express.Router();

router.get(
  '/game/profile',
  authenticate,
  asyncHandler(async (req, res) => {
    await ensureGameProfile(req.user.id);
    const [profile] = await query('SELECT * FROM game_profiles WHERE user_id = ?', [req.user.id]);

    const achievements = await query(
      `SELECT ga.*, ua.unlocked_at, IF(ua.user_id IS NULL, 0, 1) AS unlocked
       FROM game_achievements ga
       LEFT JOIN user_achievements ua ON ua.achievement_id = ga.id AND ua.user_id = ?
       ORDER BY unlocked DESC, ga.xp_reward ASC`,
      [req.user.id]
    );

    const leaderboard = await query(
      `SELECT gp.user_id, u.full_name, u.division, gp.xp, gp.level, gp.level_title,
              gp.total_harvested_kg, gp.seasonal_points, gp.progress_score
       FROM game_profiles gp
       JOIN users u ON u.id = gp.user_id
       ORDER BY gp.xp DESC
       LIMIT 10`
    );

    const cycles = await query(
      `SELECT fc.id, fc.cycle_code, fc.status, fc.current_stage_order, fc.current_stage_name,
              fc.progress_percent, fc.health_status, fc.planting_date, fc.estimated_harvest_date,
              fc.expected_yield_kg, fc.actual_yield_kg,
              c.name AS crop_name, c.slug AS crop_slug, c.category AS crop_category,
              fp.plot_code, fp.name AS plot_name, fp.size_sqft,
              f.name AS farm_name, f.location AS farm_location,
              u_farm.full_name AS farmer_name
       FROM farming_cycles fc
       JOIN crops c ON c.id = fc.crop_id
       JOIN farm_plots fp ON fp.id = fc.plot_id
       JOIN farms f ON f.id = fc.farm_id
       LEFT JOIN users u_farm ON u_farm.id = fc.assigned_farmer_id
       WHERE fc.customer_id = ?
       ORDER BY fc.status = 'completed' ASC, fc.updated_at DESC`,
      [req.user.id]
    );

    const nextLevel = LEVELS.find((l) => l.minXp > (profile?.xp || 0)) || null;
    const seasonalChallenges = [
      {
        id: 'rabi-2026',
        title: 'Rabi Winter Harvest Challenge',
        description: 'Complete 1 verified Rabi crop cycle (Tomato, Potato, or Spinach) with Grade A/A+ quality.',
        reward: '+400 Seasonal Points & Rabi Champion Badge',
        progress: Math.min(100, (profile?.total_cycles_completed || 0) * 100),
      },
      {
        id: 'diversify-bd',
        title: 'Bangladesh Crop Diversity Quest',
        description: 'Cultivate crops across 2 different divisions (e.g., Dhaka & Rajshahi).',
        reward: '+300 XP',
        progress: Math.min(100, Math.round((new Set(cycles.map((c) => c.farm_location)).size / 2) * 100)),
      },
    ];

    res.json({
      success: true,
      profile,
      nextLevel,
      levels: LEVELS,
      achievements,
      leaderboard,
      seasonalChallenges,
      virtualPlots: cycles,
    });
  })
);

router.get(
  '/notifications',
  authenticate,
  asyncHandler(async (req, res) => {
    const notifications = await query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40',
      [req.user.id]
    );
    res.json({ success: true, notifications });
  })
);

router.put(
  '/notifications/:id/read',
  authenticate,
  asyncHandler(async (req, res) => {
    await query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true });
  })
);

router.put(
  '/notifications/read-all',
  authenticate,
  asyncHandler(async (req, res) => {
    await query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user.id]);
    res.json({ success: true });
  })
);

module.exports = router;
