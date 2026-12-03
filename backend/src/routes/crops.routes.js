const express = require('express');
const { z } = require('zod');
const { query, withTransaction, parseJson } = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { AppError, asyncHandler } = require('../utils/errors');
const { logAudit } = require('../utils/audit');

const router = express.Router();

const cropSchema = z.object({
  name: z.string().min(2).max(120),
  category: z.string().min(2).max(80),
  image_url: z.string().optional().default(''),
  description: z.string().optional().default(''),
  suitable_seasons: z.string().optional().default('Rabi & Kharif'),
  soil_requirements: z.string().optional().default('Well-drained fertile loam'),
  required_area_sqft: z.coerce.number().int().positive().default(100),
  seed_requirements: z.string().optional().default('Certified seeds'),
  estimated_growing_days: z.coerce.number().int().min(15).max(300).default(75),
  estimated_harvest_days: z.coerce.number().int().min(3).max(90).default(14),
  water_requirements: z.string().optional().default('Regular drip irrigation'),
  fertilizer_requirements: z.string().optional().default('Organic compost + NPK'),
  expected_yield_min_kg: z.coerce.number().positive().default(20),
  expected_yield_max_kg: z.coerce.number().positive().default(40),
  estimated_cultivation_cost_bdt: z.coerce.number().nonnegative().default(2000),
  estimated_market_price_bdt: z.coerce.number().nonnegative().default(60),
  buyback_price_bdt: z.coerce.number().nonnegative().default(48),
  farming_instructions: z.string().optional().default(''),
  disease_info: z.array(z.string()).optional().default([]),
});

router.get(
  '/crops',
  asyncHandler(async (req, res) => {
    const { category, search, include_inactive } = req.query;
    const conds = [];
    const params = [];
    if (!include_inactive) conds.push('c.is_active = 1');
    if (category) { conds.push('c.category = ?'); params.push(category); }
    if (search) { conds.push('(c.name LIKE ? OR c.description LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }

    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const crops = await query(`SELECT c.* FROM crops c ${where} ORDER BY c.name ASC`, params);
    const varieties = await query('SELECT * FROM crop_varieties ORDER BY id ASC');
    const stages = await query('SELECT * FROM crop_stages ORDER BY crop_id ASC, stage_order ASC');

    const varMap = {};
    for (const v of varieties) {
      if (!varMap[v.crop_id]) varMap[v.crop_id] = [];
      varMap[v.crop_id].push(v);
    }
    const stageMap = {};
    for (const s of stages) {
      if (!stageMap[s.crop_id]) stageMap[s.crop_id] = [];
      stageMap[s.crop_id].push(s);
    }

    res.json({
      success: true,
      crops: crops.map((c) => ({
        ...c,
        disease_info: parseJson(c.disease_info_json, []),
        varieties: varMap[c.id] || [],
        stages: stageMap[c.id] || [],
      })),
    });
  })
);

router.get(
  '/crops/:id',
  asyncHandler(async (req, res) => {
    const [crop] = await query('SELECT * FROM crops WHERE id = ?', [req.params.id]);
    if (!crop) throw new AppError('Crop not found', 404);
    const varieties = await query('SELECT * FROM crop_varieties WHERE crop_id = ?', [crop.id]);
    const stages = await query('SELECT * FROM crop_stages WHERE crop_id = ? ORDER BY stage_order ASC', [crop.id]);
    res.json({
      success: true,
      crop: {
        ...crop,
        disease_info: parseJson(crop.disease_info_json, []),
        varieties,
        stages,
      },
    });
  })
);

router.post(
  '/admin/crops',
  authenticate,
  requireRole('admin', 'super_admin'),
  validate(cropSchema),
  asyncHandler(async (req, res) => {
    const d = req.body;
    const slug = `${d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    const cropId = await withTransaction(async (conn) => {
      const [ins] = await conn.query(
        `INSERT INTO crops (name, slug, category, image_url, description, suitable_seasons, soil_requirements, required_area_sqft, seed_requirements, estimated_growing_days, estimated_harvest_days, water_requirements, fertilizer_requirements, expected_yield_min_kg, expected_yield_max_kg, estimated_cultivation_cost_bdt, estimated_market_price_bdt, buyback_price_bdt, farming_instructions, disease_info_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [d.name, slug, d.category, d.image_url, d.description, d.suitable_seasons, d.soil_requirements, d.required_area_sqft, d.seed_requirements, d.estimated_growing_days, d.estimated_harvest_days, d.water_requirements, d.fertilizer_requirements, d.expected_yield_min_kg, d.expected_yield_max_kg, d.estimated_cultivation_cost_bdt, d.estimated_market_price_bdt, d.buyback_price_bdt, d.farming_instructions, JSON.stringify(d.disease_info)]
      );

      // Default 9 stages scaled to crop duration
      const baseStages = [
        [1, 'Land Preparation', 'land_preparation', 'soil_prep'],
        [2, 'Seed Planting', 'planting', 'seeded'],
        [3, 'Germination', 'germination', 'sprout'],
        [4, 'Seedling', 'seedling', 'seedling'],
        [5, 'Vegetative Growth', 'growing', 'vegetative'],
        [6, 'Flowering', 'flowering', 'flowering'],
        [7, 'Fruiting', 'fruiting', 'fruiting'],
        [8, 'Harvest Ready', 'harvest_ready', 'harvest_ready'],
        [9, 'Harvest Completed', 'completed', 'harvested'],
      ];
      const step = Math.max(3, Math.round(d.estimated_growing_days / 9));
      for (const [ord, name, code, visual] of baseStages) {
        await conn.query(
          `INSERT INTO crop_stages (crop_id, stage_order, name, code, day_start, day_end, visual_key, description)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [ins.insertId, ord, name, code, (ord - 1) * step, ord * step, visual, `${name} phase for ${d.name}`]
        );
      }

      await logAudit({ actorId: req.user.id, actorRole: req.user.role, action: 'CROP_CREATED', entityType: 'crop', entityId: ins.insertId, details: { name: d.name }, ip: req.ip }, conn);
      return ins.insertId;
    });

    const [crop] = await query('SELECT * FROM crops WHERE id = ?', [cropId]);
    res.status(201).json({ success: true, crop });
  })
);

router.put(
  '/admin/crops/:id',
  authenticate,
  requireRole('admin', 'super_admin'),
  asyncHandler(async (req, res) => {
    const fields = ['name', 'category', 'description', 'suitable_seasons', 'estimated_growing_days', 'estimated_cultivation_cost_bdt', 'estimated_market_price_bdt', 'buyback_price_bdt', 'buyback_max_kg', 'buyback_quality_notes', 'is_active'];
    const updates = [];
    const params = [];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        updates.push(`${f} = ?`);
        params.push(req.body[f]);
      }
    }
    if (!updates.length) throw new AppError('No fields provided to update', 400);
    params.push(req.params.id);
    await query(`UPDATE crops SET ${updates.join(', ')} WHERE id = ?`, params);
    await logAudit({ actorId: req.user.id, actorRole: req.user.role, action: 'CROP_UPDATED', entityType: 'crop', entityId: req.params.id, ip: req.ip });
    const [crop] = await query('SELECT * FROM crops WHERE id = ?', [req.params.id]);
    res.json({ success: true, crop });
  })
);

module.exports = router;
