const { pool } = require('../config/db');
const { createNotification } = require('./audit');

const LEVELS = [
  { level: 1, minXp: 0, title: 'Beginner Farmer' },
  { level: 2, minXp: 500, title: 'Skilled Farmer' },
  { level: 3, minXp: 1200, title: 'Professional Farmer' },
  { level: 4, minXp: 2500, title: 'Farm Owner' },
  { level: 5, minXp: 5000, title: 'Agriculture Entrepreneur' },
];

function computeLevel(xp) {
  let current = LEVELS[0];
  for (const tier of LEVELS) {
    if (xp >= tier.minXp) current = tier;
  }
  return current;
}

async function ensureGameProfile(userId, conn = pool) {
  await conn.query(
    `INSERT IGNORE INTO game_profiles (user_id, xp, level, level_title)
     VALUES (?, 0, 1, 'Beginner Farmer')`,
    [userId]
  );
}

async function awardXp(userId, xpDelta, extra = {}, conn = pool) {
  await ensureGameProfile(userId, conn);
  const [[profile]] = await conn.query('SELECT * FROM game_profiles WHERE user_id = ? FOR UPDATE', [userId]);

  const newXp = (profile.xp || 0) + xpDelta;
  const tier = computeLevel(newXp);
  const cyclesStarted = (profile.total_cycles_started || 0) + (extra.cyclesStarted || 0);
  const cyclesCompleted = (profile.total_cycles_completed || 0) + (extra.cyclesCompleted || 0);
  const harvestedKg = Number(profile.total_harvested_kg || 0) + Number(extra.harvestedKg || 0);
  const seasonalPoints = (profile.seasonal_points || 0) + Math.round(xpDelta * 0.6);
  const progressScore = Math.min(100, Math.round(25 + cyclesStarted * 10 + cyclesCompleted * 20 + newXp / 40));

  await conn.query(
    `UPDATE game_profiles
     SET xp = ?, level = ?, level_title = ?, last_activity_date = CURDATE(),
         streak_days = IF(last_activity_date = DATE_SUB(CURDATE(), INTERVAL 1 DAY), streak_days + 1, GREATEST(streak_days, 1)),
         total_cycles_started = ?, total_cycles_completed = ?, total_harvested_kg = ?,
         progress_score = ?, seasonal_points = ?
     WHERE user_id = ?`,
    [newXp, tier.level, tier.title, cyclesStarted, cyclesCompleted, harvestedKg, progressScore, seasonalPoints, userId]
  );

  // Unlock eligible achievements
  const [achievements] = await conn.query(
    `SELECT ga.* FROM game_achievements ga
     WHERE ga.id NOT IN (SELECT achievement_id FROM user_achievements WHERE user_id = ?)`,
    [userId]
  );

  for (const ach of achievements) {
    let unlocked = false;
    if (ach.criteria_type === 'xp_total' && newXp >= ach.criteria_value) unlocked = true;
    if (ach.criteria_type === 'cycles_started' && cyclesStarted >= ach.criteria_value) unlocked = true;
    if (ach.criteria_type === 'harvests_completed' && cyclesCompleted >= ach.criteria_value) unlocked = true;
    if (ach.criteria_type === 'plots_booked' && extra.plotsBooked) unlocked = true;
    if (ach.criteria_type === 'marketplace_trades' && extra.marketplaceTrade) unlocked = true;

    if (unlocked) {
      await conn.query('INSERT IGNORE INTO user_achievements (user_id, achievement_id) VALUES (?, ?)', [
        userId,
        ach.id,
      ]);
      await createNotification(
        {
          userId,
          type: 'achievement_unlocked',
          title: `Achievement Unlocked: ${ach.name}`,
          message: `${ach.description} (+${ach.xp_reward} XP)`,
          link: '/virtual-farm',
        },
        conn
      );
    }
  }

  return { xp: newXp, level: tier.level, level_title: tier.title };
}

module.exports = { LEVELS, computeLevel, ensureGameProfile, awardXp };
