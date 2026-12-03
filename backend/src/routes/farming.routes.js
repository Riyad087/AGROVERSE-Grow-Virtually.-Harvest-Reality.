const express = require('express');
const { z } = require('zod');
const { v4: uuidv4 } = require('uuid');
const { query, withTransaction, parseJson } = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { AppError, asyncHandler } = require('../utils/errors');
const { logAudit, createNotification, notifyAdmins } = require('../utils/audit');
const { awardXp } = require('../utils/gamification');
const { emitToUser } = require('../config/socket');

const router = express.Router();

const createCycleSchema = z.object({
  booking_id: z.coerce.number().int().positive(),
  crop_id: z.coerce.number().int().positive(),
  variety_id: z.coerce.number().int().positive().optional(),
  risk_disclosure_accepted: z.literal(true, {
    error: 'Agricultural risk disclosure must be acknowledged before starting a cycle',
  }),
  notes: z.string().max(400).optional(),
});

const issueReportSchema = z.object({
  health_status: z.enum(['watch', 'at_risk', 'damaged']),
  title: z.string().min(3).max(180),
  summary: z.string().min(5),
});

async function generateTasksForCycle(conn, cycle, crop, stages, farmerId) {
  const taskTemplates = [
    { stage: 1, title: `Prepare soil & beds for ${crop.name}`, type: 'land_preparation', day: 0 },
    { stage: 2, title: `Source seeds & plant ${crop.name}`, type: 'planting', day: 5 },
    { stage: 3, title: `Confirm germination & moisture check`, type: 'watering', day: 12 },
    { stage: 4, title: `Seedling care & starter nutrition`, type: 'fertilizing', day: 20 },
    { stage: 5, title: `Vegetative growth fertilizing & weeding`, type: 'fertilizing', day: 32 },
    { stage: 6, title: `Flowering inspection & disease scouting`, type: 'disease_check', day: 46 },
    { stage: 7, title: `Fruiting care & pest management`, type: 'pest_control', day: 60 },
    { stage: 8, title: `Pre-harvest maturity inspection`, type: 'harvest_prep', day: Math.max(20, crop.estimated_growing_days - 8) },
    { stage: 9, title: `Harvest ${crop.name} & weigh verified yield`, type: 'harvest', day: crop.estimated_growing_days },
  ];

  const scale = crop.estimated_growing_days / 85;
  for (const tpl of taskTemplates) {
    const stageRow = stages.find((s) => s.stage_order === tpl.stage);
    const offsetDays = Math.round(tpl.day * scale);
    await conn.query(
      `INSERT INTO farming_tasks
        (cycle_id, farm_id, plot_id, assigned_farmer_id, stage_order, title, task_type, instructions, scheduled_date, status, verification_status, xp_reward)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, DATE_ADD(CURDATE(), INTERVAL ? DAY), 'pending', 'unsubmitted', 60)`,
      [
        cycle.id,
        cycle.farm_id,
        cycle.plot_id,
        farmerId,
        tpl.stage,
        tpl.title,
        tpl.type,
        stageRow?.care_tips || crop.farming_instructions || `Execute ${tpl.title} and upload daylight photo evidence.`,
        offsetDays,
      ]
    );
  }
}

router.post(
  '/farming-cycles',
  authenticate,
  requireRole('customer', 'admin', 'super_admin'),
  validate(createCycleSchema),
  asyncHandler(async (req, res) => {
    const { booking_id, crop_id, variety_id, notes } = req.body;

    const cycle = await withTransaction(async (conn) => {
      const [[booking]] = await conn.query(
        `SELECT pb.*, fp.farm_id, fp.plot_code, fp.size_sqft, f.name AS farm_name
         FROM plot_bookings pb
         JOIN farm_plots fp ON fp.id = pb.plot_id
         JOIN farms f ON f.id = fp.farm_id
         WHERE pb.id = ? FOR UPDATE`,
        [booking_id]
      );
      if (!booking) throw new AppError('Plot booking not found', 404);
      if (req.user.role === 'customer' && booking.customer_id !== req.user.id) {
        throw new AppError('You do not own this plot booking', 403);
      }
      if (!['confirmed', 'active'].includes(booking.status)) {
        throw new AppError('Booking must be confirmed or active to start a farming cycle', 400);
      }

      // Prevent conflicting active cycle on the same physical plot
      const [activeCycles] = await conn.query(
        `SELECT id FROM farming_cycles
         WHERE plot_id = ? AND status NOT IN ('completed','failed','cancelled')`,
        [booking.plot_id]
      );
      if (activeCycles.length) {
        throw new AppError('This physical plot already has an active farming cycle', 409);
      }

      const [[crop]] = await conn.query('SELECT * FROM crops WHERE id = ? AND is_active = 1', [crop_id]);
      if (!crop) throw new AppError('Selected crop not found or inactive', 404);

      if (booking.size_sqft < crop.required_area_sqft) {
        throw new AppError(
          `${crop.name} requires at least ${crop.required_area_sqft} sqft, but plot ${booking.plot_code} is ${booking.size_sqft} sqft.`,
          400
        );
      }

      let variety = null;
      if (variety_id) {
        const [[vRow]] = await conn.query('SELECT * FROM crop_varieties WHERE id = ? AND crop_id = ?', [variety_id, crop_id]);
        variety = vRow || null;
      }

      const areaFactor = Math.max(1, booking.size_sqft / crop.required_area_sqft);
      const cultivationCost = Number((Number(crop.estimated_cultivation_cost_bdt) * Math.min(areaFactor, 4)).toFixed(2));
      const expectedYield = Number(
        ((((Number(crop.expected_yield_min_kg) + Number(crop.expected_yield_max_kg)) / 2) * areaFactor) * (variety?.yield_multiplier || 1)).toFixed(2)
      );
      const growingDays = variety?.growing_days || crop.estimated_growing_days;

      // Charge cultivation package from wallet atomically
      const [[wallet]] = await conn.query('SELECT * FROM wallets WHERE user_id = ? FOR UPDATE', [booking.customer_id]);
      if (!wallet || Number(wallet.available_balance_bdt) < cultivationCost) {
        throw new AppError(
          `Insufficient wallet balance for ${crop.name} cultivation package (৳${cultivationCost}). Available: ৳${Number(wallet?.available_balance_bdt || 0).toFixed(2)}`,
          400
        );
      }

      const balBefore = Number(wallet.available_balance_bdt);
      const balAfter = Number((balBefore - cultivationCost).toFixed(2));
      const cycleCode = `CYC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const txRef = `WTX-${Date.now()}-${uuidv4().slice(0, 5).toUpperCase()}`;

      await conn.query(
        'UPDATE wallets SET available_balance_bdt = ?, total_spent_bdt = total_spent_bdt + ? WHERE id = ?',
        [balAfter, cultivationCost, wallet.id]
      );
      await conn.query(
        `INSERT INTO wallet_transactions
          (wallet_id, user_id, reference_code, idempotency_key, tx_type, direction, amount_bdt, balance_before_bdt, balance_after_bdt, status, description)
         VALUES (?, ?, ?, ?, 'package_payment', 'debit', ?, ?, ?, 'completed', ?)`,
        [wallet.id, booking.customer_id, txRef, `cyc-${booking_id}-${Date.now()}`, cultivationCost, balBefore, balAfter, `Cultivation package for ${crop.name} (${cycleCode})`]
      );

      // Find default assigned farmer for this farm
      const [[farmerRow]] = await conn.query(
        'SELECT farmer_id FROM farm_farmers WHERE farm_id = ? LIMIT 1',
        [booking.farm_id]
      );
      const assignedFarmerId = farmerRow?.farmer_id || null;

      const [cycRes] = await conn.query(
        `INSERT INTO farming_cycles
          (cycle_code, booking_id, customer_id, farm_id, plot_id, crop_id, variety_id, assigned_farmer_id, planting_date, estimated_harvest_date, status, current_stage_order, current_stage_name, progress_percent, expected_yield_kg, cultivation_cost_bdt, risk_disclosure_accepted, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL ? DAY), 'pending', 0, 'Pending Admin Approval', 5, ?, ?, 1, ?)`,
        [cycleCode, booking_id, booking.customer_id, booking.farm_id, booking.plot_id, crop_id, variety?.id || null, assignedFarmerId, growingDays, expectedYield, cultivationCost, notes || null]
      );

      await conn.query("UPDATE plot_bookings SET status = 'active' WHERE id = ?", [booking_id]);
      await conn.query("UPDATE farm_plots SET availability_status = 'occupied' WHERE id = ?", [booking.plot_id]);

      await conn.query(
        `INSERT INTO crop_growth_logs (cycle_id, stage_order, stage_name, observation_type, title, summary, recorded_by)
         VALUES (?, 0, 'Pending Approval', 'verified_activity', ?, ?, ?)`,
        [cycRes.insertId, `${crop.name} Cycle Initiated`, `Customer started ${crop.name} cycle on plot ${booking.plot_code} at ${booking.farm_name}. Awaiting Farm Admin approval to dispatch physical tasks.`, req.user.id]
      );

      await awardXp(booking.customer_id, 150, { cyclesStarted: 1 }, conn);

      await createNotification(
        {
          userId: booking.customer_id,
          type: 'cycle_created',
          title: `Farming Cycle ${cycleCode} Submitted`,
          message: `Your ${crop.name} cycle on ${booking.plot_code} is pending Farm Admin approval. Real field tasks will dispatch once approved.`,
          link: `/cycles/${cycRes.insertId}`,
        },
        conn
      );

      await notifyAdmins(
        {
          type: 'cycle_pending_approval',
          title: `Approve Farming Cycle: ${cycleCode}`,
          message: `${req.user.full_name} started ${crop.name} on ${booking.plot_code} (${booking.farm_name}).`,
          link: '/admin/verifications',
        },
        conn
      );

      await logAudit(
        {
          actorId: req.user.id,
          actorRole: req.user.role,
          action: 'FARMING_CYCLE_CREATED',
          entityType: 'farming_cycle',
          entityId: cycRes.insertId,
          details: { cycle_code: cycleCode, crop: crop.name, plot: booking.plot_code, cost: cultivationCost },
          ip: req.ip,
        },
        conn
      );

      return { id: cycRes.insertId, cycle_code: cycleCode, status: 'pending', cultivation_cost_bdt: cultivationCost, expected_yield_kg: expectedYield };
    });

    res.status(201).json({ success: true, cycle });
  })
);

router.get(
  '/farming-cycles',
  authenticate,
  asyncHandler(async (req, res) => {
    const { status } = req.query;
    const conds = [];
    const params = [];

    if (req.user.role === 'customer') {
      conds.push('fc.customer_id = ?');
      params.push(req.user.id);
    } else if (req.user.role === 'farmer') {
      conds.push('fc.assigned_farmer_id = ?');
      params.push(req.user.id);
    }
    if (status) {
      conds.push('fc.status = ?');
      params.push(status);
    }

    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const cycles = await query(
      `SELECT fc.*,
              c.name AS crop_name, c.slug AS crop_slug, c.category AS crop_category, c.image_url AS crop_image,
              c.estimated_growing_days, c.buyback_price_bdt, c.estimated_market_price_bdt,
              cv.name AS variety_name,
              f.name AS farm_name, f.location AS farm_location, f.division AS farm_division,
              fp.plot_code, fp.name AS plot_name, fp.size_sqft, fp.allocation_model,
              u_cust.full_name AS customer_name, u_cust.email AS customer_email,
              u_farm.full_name AS farmer_name, u_farm.phone AS farmer_phone
       FROM farming_cycles fc
       JOIN crops c ON c.id = fc.crop_id
       LEFT JOIN crop_varieties cv ON cv.id = fc.variety_id
       JOIN farms f ON f.id = fc.farm_id
       JOIN farm_plots fp ON fp.id = fc.plot_id
       JOIN users u_cust ON u_cust.id = fc.customer_id
       LEFT JOIN users u_farm ON u_farm.id = fc.assigned_farmer_id
       ${where}
       ORDER BY fc.created_at DESC`,
      params
    );

    res.json({ success: true, cycles });
  })
);

router.get(
  '/farming-cycles/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const [cycle] = await query(
      `SELECT fc.*,
              c.name AS crop_name, c.slug AS crop_slug, c.category AS crop_category, c.image_url AS crop_image,
              c.estimated_growing_days, c.water_requirements, c.fertilizer_requirements, c.disease_info_json,
              c.buyback_price_bdt, c.estimated_market_price_bdt,
              cv.name AS variety_name,
              f.name AS farm_name, f.location AS farm_location, f.division AS farm_division, f.soil_info, f.irrigation_facilities,
              fp.plot_code, fp.name AS plot_name, fp.size_sqft, fp.dimensions, fp.allocation_model, fp.contractual_terms,
              u_cust.full_name AS customer_name, u_cust.email AS customer_email,
              u_farm.full_name AS farmer_name, u_farm.phone AS farmer_phone
       FROM farming_cycles fc
       JOIN crops c ON c.id = fc.crop_id
       LEFT JOIN crop_varieties cv ON cv.id = fc.variety_id
       JOIN farms f ON f.id = fc.farm_id
       JOIN farm_plots fp ON fp.id = fc.plot_id
       JOIN users u_cust ON u_cust.id = fc.customer_id
       LEFT JOIN users u_farm ON u_farm.id = fc.assigned_farmer_id
       WHERE fc.id = ?`,
      [req.params.id]
    );
    if (!cycle) throw new AppError('Farming cycle not found', 404);

    if (req.user.role === 'customer' && cycle.customer_id !== req.user.id) {
      throw new AppError('You do not have access to this farming cycle', 403);
    }
    if (req.user.role === 'farmer' && cycle.assigned_farmer_id !== req.user.id) {
      throw new AppError('This farming cycle is not assigned to you', 403);
    }

    const stages = await query('SELECT * FROM crop_stages WHERE crop_id = ? ORDER BY stage_order ASC', [cycle.crop_id]);
    const tasks = await query(
      `SELECT ft.*, u.full_name AS farmer_name
       FROM farming_tasks ft
       LEFT JOIN users u ON u.id = ft.assigned_farmer_id
       WHERE ft.cycle_id = ?
       ORDER BY ft.stage_order ASC, ft.scheduled_date ASC`,
      [cycle.id]
    );
    const evidenceRows = await query(
      `SELECT te.*, u.full_name AS farmer_name
       FROM task_evidence te
       JOIN farming_tasks ft ON ft.id = te.task_id
       JOIN users u ON u.id = te.farmer_id
       WHERE ft.cycle_id = ?
       ORDER BY te.submitted_at DESC`,
      [cycle.id]
    );
    const logs = await query(
      `SELECT cgl.*, u.full_name AS recorder_name
       FROM crop_growth_logs cgl
       LEFT JOIN users u ON u.id = cgl.recorded_by
       WHERE cgl.cycle_id = ?
       ORDER BY cgl.recorded_at DESC`,
      [cycle.id]
    );
    const expenses = await query('SELECT * FROM farming_expenses WHERE cycle_id = ? ORDER BY incurred_date DESC', [cycle.id]);
    const harvests = await query('SELECT * FROM harvests WHERE cycle_id = ? ORDER BY created_at DESC', [cycle.id]);

    const daysSincePlanting = cycle.planting_date
      ? Math.max(0, Math.floor((Date.now() - new Date(cycle.planting_date).getTime()) / (1000 * 60 * 60 * 24)))
      : 0;
    const estimatedProgressByCalendar = Math.min(
      100,
      Math.round((daysSincePlanting / Math.max(1, cycle.estimated_growing_days)) * 100)
    );

    res.json({
      success: true,
      cycle: {
        ...cycle,
        disease_info: parseJson(cycle.disease_info_json, []),
        days_since_planting: daysSincePlanting,
        estimated_schedule_progress: estimatedProgressByCalendar,
        verified_progress: cycle.progress_percent,
        stages,
        tasks,
        evidence: evidenceRows.map((e) => ({
          ...e,
          media_urls: parseJson(e.media_urls_json, []),
          used_materials: parseJson(e.used_materials_json, []),
        })),
        growth_logs: logs,
        expenses,
        harvests: harvests.map((h) => ({ ...h, product_images: parseJson(h.product_images_json, []) })),
      },
    });
  })
);

router.get(
  '/farming-cycles/:id/progress',
  authenticate,
  asyncHandler(async (req, res) => {
    const [cycle] = await query(
      `SELECT fc.id, fc.cycle_code, fc.customer_id, fc.assigned_farmer_id, fc.status,
              fc.current_stage_order, fc.current_stage_name, fc.progress_percent,
              fc.planting_date, fc.estimated_harvest_date, fc.health_status,
              c.name AS crop_name, c.estimated_growing_days
       FROM farming_cycles fc JOIN crops c ON c.id = fc.crop_id
       WHERE fc.id = ?`,
      [req.params.id]
    );
    if (!cycle) throw new AppError('Farming cycle not found', 404);
    if (req.user.role === 'customer' && cycle.customer_id !== req.user.id) throw new AppError('Forbidden', 403);
    if (req.user.role === 'farmer' && cycle.assigned_farmer_id !== req.user.id) throw new AppError('Forbidden', 403);

    const logs = await query(
      'SELECT * FROM crop_growth_logs WHERE cycle_id = ? ORDER BY recorded_at DESC LIMIT 20',
      [cycle.id]
    );
    const daysSincePlanting = cycle.planting_date
      ? Math.max(0, Math.floor((Date.now() - new Date(cycle.planting_date).getTime()) / (1000 * 60 * 60 * 24)))
      : 0;

    res.json({
      success: true,
      progress: {
        cycle_id: cycle.id,
        cycle_code: cycle.cycle_code,
        crop_name: cycle.crop_name,
        status: cycle.status,
        health_status: cycle.health_status,
        verified_stage_order: cycle.current_stage_order,
        verified_stage_name: cycle.current_stage_name,
        verified_progress_percent: cycle.progress_percent,
        days_since_planting: daysSincePlanting,
        estimated_calendar_percent: Math.min(100, Math.round((daysSincePlanting / Math.max(1, cycle.estimated_growing_days)) * 100)),
        estimated_harvest_date: cycle.estimated_harvest_date,
        recent_logs: logs,
      },
    });
  })
);

// Admin approves farming cycle & auto-generates real-world farmer tasks
router.post(
  '/farming-cycles/:id/approve',
  authenticate,
  requireRole('admin', 'super_admin'),
  asyncHandler(async (req, res) => {
    const assignedFarmerOverride = req.body.assigned_farmer_id ? Number(req.body.assigned_farmer_id) : null;

    const updated = await withTransaction(async (conn) => {
      const [[cycle]] = await conn.query('SELECT * FROM farming_cycles WHERE id = ? FOR UPDATE', [req.params.id]);
      if (!cycle) throw new AppError('Farming cycle not found', 404);
      if (cycle.status !== 'pending') throw new AppError('Only pending cycles can be approved', 400);

      const [[crop]] = await conn.query('SELECT * FROM crops WHERE id = ?', [cycle.crop_id]);
      const [stages] = await conn.query('SELECT * FROM crop_stages WHERE crop_id = ? ORDER BY stage_order ASC', [cycle.crop_id]);

      let farmerId = assignedFarmerOverride || cycle.assigned_farmer_id;
      if (!farmerId) {
        const [[ff]] = await conn.query('SELECT farmer_id FROM farm_farmers WHERE farm_id = ? LIMIT 1', [cycle.farm_id]);
        farmerId = ff?.farmer_id || null;
      }

      await conn.query(
        `UPDATE farming_cycles
         SET status = 'land_preparation', assigned_farmer_id = ?, current_stage_order = 1,
             current_stage_name = 'Land Preparation', progress_percent = 12, planting_date = CURDATE()
         WHERE id = ?`,
        [farmerId, cycle.id]
      );

      await generateTasksForCycle(conn, cycle, crop, stages, farmerId);

      await conn.query(
        `INSERT INTO crop_growth_logs (cycle_id, stage_order, stage_name, observation_type, title, summary, recorded_by)
         VALUES (?, 1, 'Land Preparation', 'verified_activity', ?, ?, ?)`,
        [cycle.id, 'Farming Cycle Approved & Dispatched', `Admin approved cycle ${cycle.cycle_code}. 9 physical farming tasks generated and assigned to the field farmer.`, req.user.id]
      );

      await createNotification(
        {
          userId: cycle.customer_id,
          type: 'cycle_approved',
          title: `Cycle ${cycle.cycle_code} Approved!`,
          message: `Your ${crop.name} cycle is live! Field land preparation tasks have been dispatched to your assigned farmer.`,
          link: '/virtual-farm',
        },
        conn
      );

      if (farmerId) {
        await createNotification(
          {
            userId: farmerId,
            type: 'tasks_assigned',
            title: `New Cycle Assigned: ${cycle.cycle_code}`,
            message: `You have 9 new physical farming tasks for ${crop.name}. Check your Farmer Dashboard.`,
            link: '/farmer',
          },
          conn
        );
      }

      await logAudit(
        { actorId: req.user.id, actorRole: req.user.role, action: 'FARMING_CYCLE_APPROVED', entityType: 'farming_cycle', entityId: cycle.id, details: { assigned_farmer_id: farmerId }, ip: req.ip },
        conn
      );

      emitToUser(cycle.customer_id, 'farm:updated', { cycleId: cycle.id, stageOrder: 1 });
      return { id: cycle.id, status: 'land_preparation', assigned_farmer_id: farmerId };
    });

    res.json({ success: true, cycle: updated });
  })
);

router.post(
  '/farming-cycles/:id/report-issue',
  authenticate,
  requireRole('farmer', 'admin', 'super_admin'),
  validate(issueReportSchema),
  asyncHandler(async (req, res) => {
    const { health_status, title, summary } = req.body;
    const [cycle] = await query('SELECT * FROM farming_cycles WHERE id = ?', [req.params.id]);
    if (!cycle) throw new AppError('Farming cycle not found', 404);
    if (req.user.role === 'farmer' && cycle.assigned_farmer_id !== req.user.id) {
      throw new AppError('You are not assigned to this cycle', 403);
    }

    await query('UPDATE farming_cycles SET health_status = ? WHERE id = ?', [health_status, cycle.id]);
    await query(
      `INSERT INTO crop_growth_logs (cycle_id, stage_order, stage_name, observation_type, title, summary, recorded_by)
       VALUES (?, ?, ?, 'issue_report', ?, ?, ?)`,
      [cycle.id, cycle.current_stage_order, cycle.current_stage_name, title, summary, req.user.id]
    );

    await createNotification({
      userId: cycle.customer_id,
      type: 'crop_issue_alert',
      title: `Field Advisory on ${cycle.cycle_code}: ${title}`,
      message: summary,
      link: `/cycles/${cycle.id}`,
    });
    await notifyAdmins({
      type: 'crop_issue_alert',
      title: `Crop Alert (${health_status}): ${cycle.cycle_code}`,
      message: `${req.user.full_name} reported: ${title}`,
      link: '/admin/operations',
    });

    res.json({ success: true, message: 'Issue recorded and stakeholders notified' });
  })
);

module.exports = router;
