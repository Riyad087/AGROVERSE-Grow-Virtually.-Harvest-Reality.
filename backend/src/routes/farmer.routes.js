const express = require('express');
const { z } = require('zod');
const { query, withTransaction, parseJson } = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { upload } = require('../middleware/upload');
const { AppError, asyncHandler } = require('../utils/errors');
const { logAudit, createNotification, notifyAdmins } = require('../utils/audit');
const { awardXp } = require('../utils/gamification');
const { emitToUser } = require('../config/socket');

const router = express.Router();

const STAGE_TO_CYCLE_STATUS = {
  1: 'land_preparation',
  2: 'planting',
  3: 'growing',
  4: 'growing',
  5: 'growing',
  6: 'flowering',
  7: 'fruiting',
  8: 'harvest_ready',
  9: 'harvesting',
};

const statusSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'needs_review']),
});

const verifySchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  rejection_reason: z.string().max(400).optional(),
  admin_notes: z.string().max(400).optional(),
});

router.get(
  '/farmer/dashboard',
  authenticate,
  requireRole('farmer', 'admin', 'super_admin'),
  asyncHandler(async (req, res) => {
    const farmerId = req.user.role === 'farmer' ? req.user.id : Number(req.query.farmer_id) || req.user.id;

    const farms = await query(
      `SELECT f.id, f.name, f.location, f.division, f.address, f.latitude, f.longitude, f.soil_info
       FROM farm_farmers ff JOIN farms f ON f.id = ff.farm_id
       WHERE ff.farmer_id = ?`,
      [farmerId]
    );

    const tasks = await query(
      `SELECT ft.*, fc.cycle_code, c.name AS crop_name, fp.plot_code, fp.name AS plot_name,
              f.name AS farm_name, f.location AS farm_location
       FROM farming_tasks ft
       JOIN farming_cycles fc ON fc.id = ft.cycle_id
       JOIN crops c ON c.id = fc.crop_id
       JOIN farm_plots fp ON fp.id = ft.plot_id
       JOIN farms f ON f.id = ft.farm_id
       WHERE ft.assigned_farmer_id = ?
       ORDER BY FIELD(ft.status, 'in_progress', 'pending', 'rejected', 'needs_review', 'completed'), ft.scheduled_date ASC`,
      [farmerId]
    );

    const cycles = await query(
      `SELECT fc.*, c.name AS crop_name, fp.plot_code, f.name AS farm_name, u.full_name AS customer_name
       FROM farming_cycles fc
       JOIN crops c ON c.id = fc.crop_id
       JOIN farm_plots fp ON fp.id = fc.plot_id
       JOIN farms f ON f.id = fc.farm_id
       JOIN users u ON u.id = fc.customer_id
       WHERE fc.assigned_farmer_id = ? AND fc.status NOT IN ('completed','failed','cancelled')
       ORDER BY fc.estimated_harvest_date ASC`,
      [farmerId]
    );

    const today = new Date().toISOString().slice(0, 10);
    const stats = {
      today_tasks: tasks.filter((t) => t.scheduled_date && new Date(t.scheduled_date).toISOString().slice(0, 10) <= today && ['pending', 'in_progress', 'rejected'].includes(t.status)).length,
      pending_tasks: tasks.filter((t) => ['pending', 'in_progress', 'rejected'].includes(t.status)).length,
      awaiting_review: tasks.filter((t) => t.status === 'needs_review').length,
      completed_tasks: tasks.filter((t) => t.status === 'completed').length,
      assigned_cycles: cycles.length,
    };

    res.json({ success: true, stats, farms, cycles, tasks });
  })
);

router.get(
  '/farmer/tasks',
  authenticate,
  requireRole('farmer', 'admin', 'super_admin'),
  asyncHandler(async (req, res) => {
    const { status } = req.query;
    const conds = [];
    const params = [];

    if (req.user.role === 'farmer') {
      conds.push('ft.assigned_farmer_id = ?');
      params.push(req.user.id);
    }
    if (status) {
      conds.push('ft.status = ?');
      params.push(status);
    }

    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const tasks = await query(
      `SELECT ft.*, fc.cycle_code, c.name AS crop_name, fp.plot_code, f.name AS farm_name,
              u.full_name AS farmer_name
       FROM farming_tasks ft
       JOIN farming_cycles fc ON fc.id = ft.cycle_id
       JOIN crops c ON c.id = fc.crop_id
       JOIN farm_plots fp ON fp.id = ft.plot_id
       JOIN farms f ON f.id = ft.farm_id
       LEFT JOIN users u ON u.id = ft.assigned_farmer_id
       ${where}
       ORDER BY ft.scheduled_date ASC`,
      params
    );
    res.json({ success: true, tasks });
  })
);

router.get(
  '/farmer/tasks/:id',
  authenticate,
  requireRole('farmer', 'admin', 'super_admin'),
  asyncHandler(async (req, res) => {
    const [task] = await query(
      `SELECT ft.*, fc.cycle_code, fc.current_stage_name, c.name AS crop_name,
              fp.plot_code, fp.name AS plot_name, f.name AS farm_name, f.location AS farm_location
       FROM farming_tasks ft
       JOIN farming_cycles fc ON fc.id = ft.cycle_id
       JOIN crops c ON c.id = fc.crop_id
       JOIN farm_plots fp ON fp.id = ft.plot_id
       JOIN farms f ON f.id = ft.farm_id
       WHERE ft.id = ?`,
      [req.params.id]
    );
    if (!task) throw new AppError('Task not found', 404);
    if (req.user.role === 'farmer' && task.assigned_farmer_id !== req.user.id) {
      throw new AppError('You are not assigned to this task', 403);
    }

    const evidence = await query(
      'SELECT * FROM task_evidence WHERE task_id = ? ORDER BY submitted_at DESC',
      [task.id]
    );

    res.json({
      success: true,
      task: {
        ...task,
        evidence: evidence.map((e) => ({
          ...e,
          media_urls: parseJson(e.media_urls_json, []),
          used_materials: parseJson(e.used_materials_json, []),
        })),
      },
    });
  })
);

router.put(
  '/farmer/tasks/:id/status',
  authenticate,
  requireRole('farmer', 'admin', 'super_admin'),
  validate(statusSchema),
  asyncHandler(async (req, res) => {
    const [task] = await query('SELECT * FROM farming_tasks WHERE id = ?', [req.params.id]);
    if (!task) throw new AppError('Task not found', 404);
    if (req.user.role === 'farmer' && task.assigned_farmer_id !== req.user.id) {
      throw new AppError('You can only update your own assigned tasks', 403);
    }
    if (task.status === 'completed') {
      throw new AppError('Verified completed tasks cannot be reverted', 400);
    }

    await query('UPDATE farming_tasks SET status = ? WHERE id = ?', [req.body.status, task.id]);
    await logAudit({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'TASK_STATUS_UPDATED',
      entityType: 'farming_task',
      entityId: task.id,
      details: { status: req.body.status },
      ip: req.ip,
    });

    res.json({ success: true, task_id: task.id, status: req.body.status });
  })
);

// Farmer submits task completion evidence (supports uploaded images/videos + offline draft sync)
router.post(
  '/farmer/tasks/:id/evidence',
  authenticate,
  requireRole('farmer', 'admin', 'super_admin'),
  upload.array('media', 5),
  asyncHandler(async (req, res) => {
    const [task] = await query(
      `SELECT ft.*, fc.cycle_code, fc.customer_id, c.name AS crop_name, fp.plot_code
       FROM farming_tasks ft
       JOIN farming_cycles fc ON fc.id = ft.cycle_id
       JOIN crops c ON c.id = fc.crop_id
       JOIN farm_plots fp ON fp.id = ft.plot_id
       WHERE ft.id = ?`,
      [req.params.id]
    );
    if (!task) throw new AppError('Task not found', 404);
    if (req.user.role === 'farmer' && task.assigned_farmer_id !== req.user.id) {
      throw new AppError('You are not assigned to this task', 403);
    }

    const description = (req.body.description || '').trim();
    if (description.length < 5) {
      throw new AppError('Please provide a field completion description (at least 5 characters)', 400);
    }

    const uploadedUrls = (req.files || []).map((f) => `/uploads/${f.filename}`);
    let extraUrls = [];
    if (req.body.media_urls) {
      extraUrls = Array.isArray(req.body.media_urls)
        ? req.body.media_urls
        : parseJson(req.body.media_urls, req.body.media_urls.split(',').map((s) => s.trim()).filter(Boolean));
    }
    const mediaUrls = [...uploadedUrls, ...extraUrls];

    let usedMaterials = [];
    if (req.body.used_materials) {
      usedMaterials = Array.isArray(req.body.used_materials)
        ? req.body.used_materials
        : parseJson(req.body.used_materials, req.body.used_materials.split(',').map((s) => s.trim()).filter(Boolean));
    }

    const hasIssue = req.body.has_issue === true || req.body.has_issue === 'true' || req.body.has_issue === '1';
    const issueType = hasIssue ? req.body.issue_type || 'Field Observation' : null;
    const issueSeverity = hasIssue ? req.body.issue_severity || 'medium' : 'none';

    const evidenceId = await withTransaction(async (conn) => {
      const [evRes] = await conn.query(
        `INSERT INTO task_evidence
          (task_id, farmer_id, description, media_urls_json, used_materials_json, input_quantity, notes, has_issue, issue_type, issue_severity, offline_draft_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          task.id,
          req.user.id,
          description,
          JSON.stringify(mediaUrls),
          JSON.stringify(usedMaterials),
          req.body.input_quantity || null,
          req.body.notes || null,
          hasIssue ? 1 : 0,
          issueType,
          issueSeverity,
          req.body.offline_draft_id || null,
        ]
      );

      await conn.query(
        `UPDATE farming_tasks
         SET status = 'needs_review', verification_status = 'pending_review', completed_at = NOW(), rejection_reason = NULL
         WHERE id = ?`,
        [task.id]
      );

      if (hasIssue && ['high', 'critical'].includes(issueSeverity)) {
        await conn.query("UPDATE farming_cycles SET health_status = 'at_risk' WHERE id = ?", [task.cycle_id]);
      }

      await notifyAdmins(
        {
          type: 'evidence_submitted',
          title: `Verify Field Evidence: ${task.cycle_code}`,
          message: `${req.user.full_name} submitted completion evidence for "${task.title}" on ${task.plot_code}.`,
          link: '/admin/verifications',
        },
        conn
      );

      await logAudit(
        {
          actorId: req.user.id,
          actorRole: req.user.role,
          action: 'TASK_EVIDENCE_SUBMITTED',
          entityType: 'farming_task',
          entityId: task.id,
          details: { media_count: mediaUrls.length, has_issue: hasIssue },
          ip: req.ip,
        },
        conn
      );

      return evRes.insertId;
    });

    res.status(201).json({
      success: true,
      evidence_id: evidenceId,
      media_urls: mediaUrls,
      message: 'Evidence submitted for Farm Admin verification. Virtual farm updates once verified.',
    });
  })
);

// Admin verifies farmer evidence -> ONLY verified activities advance the customer's virtual farm!
router.post(
  '/admin/tasks/:id/verify',
  authenticate,
  requireRole('admin', 'super_admin'),
  validate(verifySchema),
  asyncHandler(async (req, res) => {
    const { decision, rejection_reason, admin_notes } = req.body;

    const result = await withTransaction(async (conn) => {
      const [[task]] = await conn.query(
        `SELECT ft.*, fc.customer_id, fc.cycle_code, fc.crop_id, fc.current_stage_order, c.name AS crop_name
         FROM farming_tasks ft
         JOIN farming_cycles fc ON fc.id = ft.cycle_id
         JOIN crops c ON c.id = fc.crop_id
         WHERE ft.id = ? FOR UPDATE`,
        [req.params.id]
      );
      if (!task) throw new AppError('Farming task not found', 404);

      if (decision === 'rejected') {
        await conn.query(
          `UPDATE farming_tasks
           SET status = 'rejected', verification_status = 'rejected', verified_by = ?, verified_at = NOW(), rejection_reason = ?
           WHERE id = ?`,
          [req.user.id, rejection_reason || 'Evidence insufficient — please re-upload clear daylight photo.', task.id]
        );
        if (task.assigned_farmer_id) {
          await createNotification(
            {
              userId: task.assigned_farmer_id,
              type: 'task_rejected',
              title: `Re-submission Needed: ${task.title}`,
              message: rejection_reason || 'Admin requested clearer evidence for this field task.',
              link: '/farmer',
            },
            conn
          );
        }
        await logAudit({ actorId: req.user.id, actorRole: req.user.role, action: 'TASK_REJECTED', entityType: 'farming_task', entityId: task.id, details: { rejection_reason }, ip: req.ip }, conn);
        return { task_id: task.id, status: 'rejected' };
      }

      // Approved!
      await conn.query(
        `UPDATE farming_tasks
         SET status = 'completed', verification_status = 'approved', verified_by = ?, verified_at = NOW(), rejection_reason = NULL
         WHERE id = ?`,
        [req.user.id, task.id]
      );

      // Compute verified cycle stage advancement
      const [[stageRow]] = await conn.query(
        'SELECT * FROM crop_stages WHERE crop_id = ? AND stage_order = ?',
        [task.crop_id, task.stage_order]
      );
      const [[latestEvidence]] = await conn.query(
        'SELECT * FROM task_evidence WHERE task_id = ? ORDER BY submitted_at DESC LIMIT 1',
        [task.id]
      );
      const mediaUrls = parseJson(latestEvidence?.media_urls_json, []);

      const newStageOrder = Math.max(task.current_stage_order, task.stage_order);
      const newStageName = stageRow?.name || `Stage ${newStageOrder}`;
      const newCycleStatus = STAGE_TO_CYCLE_STATUS[newStageOrder] || 'growing';
      const newProgress = Math.min(98, Math.round((newStageOrder / 9) * 100));

      await conn.query(
        `UPDATE farming_cycles
         SET current_stage_order = ?, current_stage_name = ?, status = ?, progress_percent = ?
         WHERE id = ?`,
        [newStageOrder, newStageName, newCycleStatus, newProgress, task.cycle_id]
      );

      await conn.query(
        `INSERT INTO crop_growth_logs (cycle_id, task_id, stage_order, stage_name, observation_type, title, summary, media_url, recorded_by)
         VALUES (?, ?, ?, ?, 'verified_activity', ?, ?, ?, ?)`,
        [
          task.cycle_id,
          task.id,
          newStageOrder,
          newStageName,
          `Verified: ${task.title}`,
          admin_notes || latestEvidence?.description || `Real-world task "${task.title}" verified by Farm Admin.`,
          mediaUrls[0] || null,
          req.user.id,
        ]
      );

      await awardXp(task.customer_id, task.xp_reward || 60, {}, conn);

      await createNotification(
        {
          userId: task.customer_id,
          type: 'stage_update',
          title: `${task.crop_name} Updated: ${newStageName}`,
          message: `Verified field activity "${task.title}" completed! Your virtual farm now reflects Stage ${newStageOrder}/9 (+${task.xp_reward || 60} XP).`,
          link: '/virtual-farm',
        },
        conn
      );

      if (task.assigned_farmer_id) {
        await createNotification(
          {
            userId: task.assigned_farmer_id,
            type: 'task_approved',
            title: `Evidence Approved: ${task.title}`,
            message: `Admin approved your submission for cycle ${task.cycle_code}.`,
            link: '/farmer',
          },
          conn
        );
      }

      await logAudit(
        {
          actorId: req.user.id,
          actorRole: req.user.role,
          action: 'TASK_VERIFIED_APPROVED',
          entityType: 'farming_task',
          entityId: task.id,
          details: { cycle_id: task.cycle_id, new_stage: newStageName, new_progress: newProgress },
          ip: req.ip,
        },
        conn
      );

      emitToUser(task.customer_id, 'farm:updated', {
        cycleId: task.cycle_id,
        stageOrder: newStageOrder,
        stageName: newStageName,
        progress: newProgress,
      });

      return {
        task_id: task.id,
        status: 'completed',
        cycle_stage: newStageName,
        cycle_progress: newProgress,
      };
    });

    res.json({ success: true, verification: result });
  })
);

module.exports = router;
