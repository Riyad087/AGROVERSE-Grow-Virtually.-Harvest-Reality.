const express = require('express');
const { z } = require('zod');
const { query, parseJson } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../utils/errors');

const router = express.Router();

const diagnoseSchema = z.object({
  crop_id: z.coerce.number().int().positive().optional(),
  symptoms: z.string().min(4).max(600),
});

const KNOWLEDGE_RULES = [
  {
    keywords: ['yellow', 'curl', 'curling', 'mosaic', 'whitefly'],
    diagnosis: 'Viral Leaf Curl / Mosaic Stress',
    severity: 'high',
    organic_action: 'Remove severely curled shoots, install yellow sticky traps, and spray Neem oil (3ml/L) to suppress whitefly vectors.',
    prevention: 'Use virus-tolerant BARI varieties and insect-proof nursery netting.',
  },
  {
    keywords: ['spot', 'brown', 'blight', 'black', 'fungus', 'rot', 'lesion'],
    diagnosis: 'Fungal Blight / Leaf Spot',
    severity: 'high',
    organic_action: 'Prune infected lower leaves immediately, switch from overhead watering to root drip, and apply Trichoderma or copper-based fungicide per BARI SOP.',
    prevention: 'Maintain airflow via proper spacing and avoid wet foliage overnight.',
  },
  {
    keywords: ['hole', 'borer', 'worm', 'caterpillar', 'bite', 'pest', 'insect', 'aphid', 'thrip'],
    diagnosis: 'Insect / Pest Infestation (Borer / Aphid / Thrips)',
    severity: 'medium',
    organic_action: 'Deploy species-specific pheromone traps, wash leaves with mild soapy neem extract, and hand-remove damaged fruits.',
    prevention: 'Weekly underside leaf scouting and straw mulching around stems.',
  },
  {
    keywords: ['wilt', 'droop', 'dry', 'soft', 'water', 'root'],
    diagnosis: 'Moisture Stress or Soil-Borne Wilt',
    severity: 'medium',
    organic_action: 'Check topsoil moisture at 5cm depth; ensure drainage channels are clear if waterlogged, or inspect collar zone for bacterial wilt.',
    prevention: 'Use raised beds and rotate crops across families every season.',
  },
];

router.post(
  '/assistant/diagnose',
  authenticate,
  validate(diagnoseSchema),
  asyncHandler(async (req, res) => {
    const { crop_id, symptoms } = req.body;
    const text = symptoms.toLowerCase();

    let crop = null;
    if (crop_id) {
      const rows = await query('SELECT id, name, disease_info_json, water_requirements, fertilizer_requirements FROM crops WHERE id = ?', [crop_id]);
      if (rows.length) {
        crop = { ...rows[0], disease_info: parseJson(rows[0].disease_info_json, []) };
      }
    }

    const matched = KNOWLEDGE_RULES.filter((r) => r.keywords.some((kw) => text.includes(kw)));
    const primary = matched[0] || {
      diagnosis: 'General Nutrient or Environmental Stress',
      severity: 'low',
      organic_action: 'Inspect soil moisture, review recent fertilizer logs, and request a daytime photo inspection from the assigned field farmer.',
      prevention: 'Follow scheduled vermicompost enrichment and regular field scouting.',
    };

    res.json({
      success: true,
      advisory: {
        crop_name: crop?.name || 'General Crop',
        known_crop_risks: crop?.disease_info || [],
        primary_diagnosis: primary.diagnosis,
        severity: primary.severity,
        recommended_action: primary.organic_action,
        prevention: primary.prevention,
        disclaimer: 'Advisory guidance only — always confirm with a verified AgroVerse agronomist or field inspection before applying treatments.',
      },
    });
  })
);

module.exports = router;
