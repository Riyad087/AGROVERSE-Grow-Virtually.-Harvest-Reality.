const express = require('express');
const { z } = require('zod');
const { v4: uuidv4 } = require('uuid');
const { query, withTransaction, parseJson } = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { upload } = require('../middleware/upload');
const { AppError, asyncHandler } = require('../utils/errors');
const { logAudit, createNotification, notifyAdmins } = require('../utils/audit');
const { awardXp } = require('../utils/gamification');
const { emitToUser } = require('../config/socket');

const router = express.Router();

const GRADE_BUYBACK_MULT = { 'A+': 1.05, A: 1.0, B: 0.85, C: 0.7 };

const decisionSchema = z.object({
  decision: z.enum(['delivery_requested', 'farm_pickup', 'sold_to_agroverse', 'listed_on_marketplace']),
  recipient_name: z.string().max(120).optional(),
  recipient_phone: z.string().max(30).optional(),
  address: z.string().max(400).optional(),
  scheduled_date: z.string().optional(),
  listing_price_per_kg: z.coerce.number().positive().optional(),
  listing_title: z.string().max(180).optional(),
  listing_description: z.string().max(600).optional(),
  delivery_available: z.boolean().optional().default(true),
});

router.get(
  '/harvests',
  authenticate,
  asyncHandler(async (req, res) => {
    const conds = [];
    const params = [];
    if (req.user.role === 'customer') {
      conds.push('h.customer_id = ?');
      params.push(req.user.id);
    } else if (req.user.role === 'farmer') {
      conds.push('h.farmer_id = ?');
      params.push(req.user.id);
    }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const harvests = await query(
      `SELECT h.*, fc.cycle_code, c.name AS crop_name, c.category AS crop_category,
              c.estimated_market_price_bdt, c.buyback_price_bdt AS default_buyback_price,
              c.buyback_quality_notes, c.image_url AS crop_image,
              f.name AS farm_name, f.location AS farm_location, f.division AS farm_division,
              fp.plot_code, u_cust.full_name AS customer_name, u_farm.full_name AS farmer_name
       FROM harvests h
       JOIN farming_cycles fc ON fc.id = h.cycle_id
       JOIN crops c ON c.id = h.crop_id
       JOIN farms f ON f.id = fc.farm_id
       JOIN farm_plots fp ON fp.id = fc.plot_id
       JOIN users u_cust ON u_cust.id = h.customer_id
       JOIN users u_farm ON u_farm.id = h.farmer_id
       ${where}
       ORDER BY h.created_at DESC`,
      params
    );

    res.json({
      success: true,
      harvests: harvests.map((h) => ({
        ...h,
        product_images: parseJson(h.product_images_json, []),
        estimated_buyback_total: Number(
          (
            Number(h.harvested_quantity_kg) *
            Number(h.buyback_price_per_kg || h.default_buyback_price) *
            (GRADE_BUYBACK_MULT[h.quality_grade] || 1)
          ).toFixed(2)
        ),
      })),
    });
  })
);

// Farmer submits actual harvested yield
router.post(
  '/harvests',
  authenticate,
  requireRole('farmer', 'admin', 'super_admin'),
  upload.array('media', 5),
  asyncHandler(async (req, res) => {
    const cycleId = Number(req.body.cycle_id);
    const harvestedQty = Number(req.body.harvested_quantity_kg);
    const qualityGrade = ['A+', 'A', 'B', 'C'].includes(req.body.quality_grade) ? req.body.quality_grade : 'A';
    const farmerNotes = req.body.farmer_notes || '';

    if (!cycleId || !harvestedQty || harvestedQty <= 0) {
      throw new AppError('Valid cycle_id and positive harvested_quantity_kg are required', 400);
    }

    const uploadedUrls = (req.files || []).map((f) => `/uploads/${f.filename}`);
    const extraUrls = req.body.product_images
      ? parseJson(req.body.product_images, [req.body.product_images].filter(Boolean))
      : [];
    const images = [...uploadedUrls, ...extraUrls];

    const harvest = await withTransaction(async (conn) => {
      const [[cycle]] = await conn.query(
        `SELECT fc.*, c.name AS crop_name, c.buyback_price_bdt, c.image_url
         FROM farming_cycles fc JOIN crops c ON c.id = fc.crop_id
         WHERE fc.id = ? FOR UPDATE`,
        [cycleId]
      );
      if (!cycle) throw new AppError('Farming cycle not found', 404);
      if (req.user.role === 'farmer' && cycle.assigned_farmer_id !== req.user.id) {
        throw new AppError('You are not assigned to this farming cycle', 403);
      }

      const harvestCode = `HRV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const finalImages = images.length ? images : [cycle.image_url].filter(Boolean);

      const [ins] = await conn.query(
        `INSERT INTO harvests
          (harvest_code, cycle_id, crop_id, customer_id, farmer_id, actual_harvest_date, harvested_quantity_kg, quality_grade, product_images_json, farmer_notes, verification_status, buyback_price_per_kg)
         VALUES (?, ?, ?, ?, ?, CURDATE(), ?, ?, ?, ?, 'pending', ?)`,
        [harvestCode, cycle.id, cycle.crop_id, cycle.customer_id, req.user.id, harvestedQty, qualityGrade, JSON.stringify(finalImages), farmerNotes, cycle.buyback_price_bdt]
      );

      await conn.query("UPDATE farming_cycles SET status = 'harvesting', actual_yield_kg = ? WHERE id = ?", [
        harvestedQty,
        cycle.id,
      ]);

      await notifyAdmins(
        {
          type: 'harvest_pending',
          title: `Verify Harvest ${harvestCode}: ${harvestedQty} kg ${cycle.crop_name}`,
          message: `${req.user.full_name} recorded Grade ${qualityGrade} harvest for cycle ${cycle.cycle_code}.`,
          link: '/admin/verifications',
        },
        conn
      );

      await logAudit(
        { actorId: req.user.id, actorRole: req.user.role, action: 'HARVEST_SUBMITTED', entityType: 'harvest', entityId: ins.insertId, details: { harvestCode, harvestedQty, qualityGrade }, ip: req.ip },
        conn
      );

      return { id: ins.insertId, harvest_code: harvestCode, harvested_quantity_kg: harvestedQty, quality_grade: qualityGrade, verification_status: 'pending' };
    });

    res.status(201).json({ success: true, harvest });
  })
);

// Admin verifies harvest record
router.post(
  '/admin/harvests/:id/verify',
  authenticate,
  requireRole('admin', 'super_admin'),
  asyncHandler(async (req, res) => {
    const decision = req.body.decision === 'rejected' ? 'rejected' : 'approved';
    const customBuyback = req.body.buyback_price_per_kg ? Number(req.body.buyback_price_per_kg) : null;

    const result = await withTransaction(async (conn) => {
      const [[harvest]] = await conn.query(
        `SELECT h.*, c.name AS crop_name, fc.cycle_code
         FROM harvests h
         JOIN crops c ON c.id = h.crop_id
         JOIN farming_cycles fc ON fc.id = h.cycle_id
         WHERE h.id = ? FOR UPDATE`,
        [req.params.id]
      );
      if (!harvest) throw new AppError('Harvest record not found', 404);

      if (decision === 'rejected') {
        await conn.query(
          "UPDATE harvests SET verification_status = 'rejected', verified_by = ?, verified_at = NOW() WHERE id = ?",
          [req.user.id, harvest.id]
        );
        return { id: harvest.id, verification_status: 'rejected' };
      }

      const buybackRate = customBuyback || Number(harvest.buyback_price_per_kg);
      await conn.query(
        `UPDATE harvests
         SET verification_status = 'approved', verified_by = ?, verified_at = NOW(), buyback_price_per_kg = ?
         WHERE id = ?`,
        [req.user.id, buybackRate, harvest.id]
      );

      await conn.query(
        `UPDATE farming_cycles
         SET status = 'harvest_ready', current_stage_order = 8, current_stage_name = 'Harvest Ready',
             progress_percent = 95, actual_yield_kg = ?, actual_harvest_date = ?
         WHERE id = ?`,
        [harvest.harvested_quantity_kg, harvest.actual_harvest_date, harvest.cycle_id]
      );

      await conn.query(
        `INSERT INTO crop_growth_logs (cycle_id, stage_order, stage_name, observation_type, title, summary, recorded_by)
         VALUES (?, 8, 'Harvest Ready', 'verified_activity', ?, ?, ?)`,
        [harvest.cycle_id, `Verified Harvest: ${harvest.harvested_quantity_kg} kg (Grade ${harvest.quality_grade})`, `Harvest ${harvest.harvest_code} approved by Admin. Customer may now choose delivery, buyback at ৳${buybackRate}/kg, or marketplace listing.`, req.user.id]
      );

      await awardXp(harvest.customer_id, 250, { cyclesCompleted: 1, harvestedKg: harvest.harvested_quantity_kg }, conn);

      await createNotification(
        {
          userId: harvest.customer_id,
          type: 'harvest_approved',
          title: `Harvest Verified: ${harvest.harvested_quantity_kg} kg ${harvest.crop_name}!`,
          message: `Grade ${harvest.quality_grade} harvest approved! Choose Home Delivery, Farm Pickup, Sell to AgroVerse (৳${buybackRate}/kg), or List on Marketplace.`,
          link: '/harvests',
        },
        conn
      );

      emitToUser(harvest.customer_id, 'farm:updated', { cycleId: harvest.cycle_id, stageOrder: 8, stageName: 'Harvest Ready' });
      await logAudit({ actorId: req.user.id, actorRole: req.user.role, action: 'HARVEST_APPROVED', entityType: 'harvest', entityId: harvest.id, details: { qty: harvest.harvested_quantity_kg, buybackRate }, ip: req.ip }, conn);

      return { id: harvest.id, verification_status: 'approved', buyback_price_per_kg: buybackRate };
    });

    res.json({ success: true, harvest: result });
  })
);

// Customer Harvest Decision (Receive / Buyback to AgroVerse / List on Marketplace)
router.post(
  '/harvests/:id/decision',
  authenticate,
  requireRole('customer', 'admin', 'super_admin'),
  validate(decisionSchema),
  asyncHandler(async (req, res) => {
    const d = req.body;

    const outcome = await withTransaction(async (conn) => {
      const [[harvest]] = await conn.query(
        `SELECT h.*, c.name AS crop_name, c.category AS crop_category, c.estimated_market_price_bdt, c.image_url,
                fc.plot_id, fc.farm_id, f.name AS farm_name, f.location AS farm_location, f.division AS farm_division
         FROM harvests h
         JOIN crops c ON c.id = h.crop_id
         JOIN farming_cycles fc ON fc.id = h.cycle_id
         JOIN farms f ON f.id = fc.farm_id
         WHERE h.id = ? FOR UPDATE`,
        [req.params.id]
      );
      if (!harvest) throw new AppError('Harvest record not found', 404);
      if (req.user.role === 'customer' && harvest.customer_id !== req.user.id) {
        throw new AppError('You do not own this harvest', 403);
      }
      if (harvest.verification_status !== 'approved') {
        throw new AppError('Harvest must be verified by an administrator before making a decision', 400);
      }
      if (harvest.decision_status !== 'pending') {
        throw new AppError(`A decision (${harvest.decision_status}) has already been executed for this harvest`, 409);
      }

      const qty = Number(harvest.harvested_quantity_kg);
      let summary = {};

      if (d.decision === 'delivery_requested' || d.decision === 'farm_pickup') {
        const trackingCode = `TRK-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
        const deliveryType = d.decision === 'farm_pickup' ? 'farm_pickup' : 'home_delivery';
        const addr =
          deliveryType === 'farm_pickup'
            ? `${harvest.farm_name}, ${harvest.farm_location}`
            : d.address || req.user.address || 'Dhaka, Bangladesh';

        const [delRes] = await conn.query(
          `INSERT INTO delivery_records (tracking_code, harvest_id, customer_id, delivery_type, recipient_name, recipient_phone, address, scheduled_date, status, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'requested', ?)`,
          [
            trackingCode,
            harvest.id,
            harvest.customer_id,
            deliveryType,
            d.recipient_name || req.user.full_name,
            d.recipient_phone || req.user.phone || '',
            addr,
            d.scheduled_date || null,
            `${qty} kg Grade ${harvest.quality_grade} ${harvest.crop_name}`,
          ]
        );
        summary = { delivery_id: delRes.insertId, tracking_code: trackingCode, delivery_type: deliveryType };
      } else if (d.decision === 'sold_to_agroverse') {
        const gradeMult = GRADE_BUYBACK_MULT[harvest.quality_grade] || 1;
        const unitPrice = Number((Number(harvest.buyback_price_per_kg) * gradeMult).toFixed(2));
        const payout = Number((qty * unitPrice).toFixed(2));

        // Credit customer wallet atomically
        const [[wallet]] = await conn.query('SELECT * FROM wallets WHERE user_id = ? FOR UPDATE', [harvest.customer_id]);
        const balBefore = Number(wallet.available_balance_bdt);
        const balAfter = Number((balBefore + payout).toFixed(2));
        const txRef = `WTX-BUYBACK-${Date.now()}-${uuidv4().slice(0, 4).toUpperCase()}`;

        await conn.query(
          'UPDATE wallets SET available_balance_bdt = ?, total_earned_bdt = total_earned_bdt + ? WHERE id = ?',
          [balAfter, payout, wallet.id]
        );
        await conn.query(
          `INSERT INTO wallet_transactions
            (wallet_id, user_id, reference_code, idempotency_key, tx_type, direction, amount_bdt, balance_before_bdt, balance_after_bdt, status, description)
           VALUES (?, ?, ?, ?, 'buyback_payout', 'credit', ?, ?, ?, 'completed', ?)`,
          [wallet.id, harvest.customer_id, txRef, `buyback-${harvest.id}`, payout, balBefore, balAfter, `AgroVerse buyback payout for ${qty} kg ${harvest.crop_name} (${harvest.harvest_code})`]
        );

        // Add purchased crop to AgroVerse inventory & create AgroVerse marketplace listing
        const [[adminUser]] = await conn.query(
          "SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name IN ('admin','super_admin') LIMIT 1"
        );
        const agroOwnerId = adminUser?.id || req.user.id;
        const retailPrice = Number(harvest.estimated_market_price_bdt) || Number((unitPrice * 1.25).toFixed(2));
        const [invRes] = await conn.query(
          `INSERT INTO inventory (harvest_id, owner_id, crop_id, owner_type, quality_grade, total_quantity_kg, available_quantity_kg, unit_price_bdt, pickup_location, delivery_available)
           VALUES (?, ?, ?, 'agroverse', ?, ?, ?, ?, ?, 1)`,
          [harvest.id, agroOwnerId, harvest.crop_id, harvest.quality_grade, qty, qty, retailPrice, harvest.farm_location]
        );
        const imgs = parseJson(harvest.product_images_json, [harvest.image_url]);
        await conn.query(
          `INSERT INTO marketplace_listings (inventory_id, seller_id, crop_id, title, description, category, quality_grade, price_per_kg, available_quantity_kg, images_json, pickup_location, division, delivery_available, is_agroverse_owned, quality_verified)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1)`,
          [
            invRes.insertId, agroOwnerId, harvest.crop_id,
            `AgroVerse Verified ${harvest.crop_name} (${harvest.farm_name})`,
            `Grade ${harvest.quality_grade} fresh harvest acquired via AgroVerse buyback program.`,
            harvest.crop_category, harvest.quality_grade, retailPrice, qty, JSON.stringify(imgs),
            harvest.farm_location, harvest.farm_division,
          ]
        );

        summary = { payout_bdt: payout, unit_buyback_bdt: unitPrice, wallet_balance_after: balAfter };
      } else if (d.decision === 'listed_on_marketplace') {
        const pricePerKg = d.listing_price_per_kg || Number(harvest.estimated_market_price_bdt) || 65;
        const [invRes] = await conn.query(
          `INSERT INTO inventory (harvest_id, owner_id, crop_id, owner_type, quality_grade, total_quantity_kg, available_quantity_kg, unit_price_bdt, pickup_location, delivery_available)
           VALUES (?, ?, ?, 'customer', ?, ?, ?, ?, ?, ?)`,
          [harvest.id, harvest.customer_id, harvest.crop_id, harvest.quality_grade, qty, qty, pricePerKg, harvest.farm_location, d.delivery_available ? 1 : 0]
        );

        const imgs = parseJson(harvest.product_images_json, [harvest.image_url]);
        const [lstRes] = await conn.query(
          `INSERT INTO marketplace_listings (inventory_id, seller_id, crop_id, title, description, category, quality_grade, price_per_kg, available_quantity_kg, images_json, pickup_location, division, delivery_available, is_agroverse_owned, quality_verified)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1)`,
          [
            invRes.insertId,
            harvest.customer_id,
            harvest.crop_id,
            d.listing_title || `Fresh ${harvest.crop_name} — ${harvest.farm_name} (Grade ${harvest.quality_grade})`,
            d.listing_description || `Directly harvested ${qty} kg verified ${harvest.crop_name} from ${harvest.farm_name}.`,
            harvest.crop_category,
            harvest.quality_grade,
            pricePerKg,
            qty,
            JSON.stringify(imgs),
            harvest.farm_location,
            harvest.farm_division,
            d.delivery_available ? 1 : 0,
          ]
        );

        await conn.query('UPDATE users SET is_verified_seller = 1 WHERE id = ?', [harvest.customer_id]);
        await awardXp(harvest.customer_id, 100, { marketplaceTrade: true }, conn);
        summary = { listing_id: lstRes.insertId, inventory_id: invRes.insertId, price_per_kg: pricePerKg, available_quantity_kg: qty };
      }

      await conn.query(
        'UPDATE harvests SET decision_status = ?, decided_at = NOW() WHERE id = ?',
        [d.decision, harvest.id]
      );

      // Mark cycle completed & release plot back to available for next seasonal rotation
      await conn.query(
        `UPDATE farming_cycles
         SET status = 'completed', current_stage_order = 9, current_stage_name = 'Harvest Completed', progress_percent = 100
         WHERE id = ?`,
        [harvest.cycle_id]
      );
      await conn.query("UPDATE farm_plots SET availability_status = 'available', current_customer_id = NULL WHERE id = ?", [
        harvest.plot_id,
      ]);

      await createNotification(
        {
          userId: harvest.customer_id,
          type: 'harvest_decision',
          title: `Harvest Decision Confirmed (${harvest.harvest_code})`,
          message: `Your choice "${d.decision.replace(/_/g, ' ')}" for ${qty} kg ${harvest.crop_name} has been processed.`,
          link: d.decision === 'listed_on_marketplace' ? '/marketplace' : '/harvests',
        },
        conn
      );

      await logAudit(
        { actorId: req.user.id, actorRole: req.user.role, action: 'HARVEST_DECISION_EXECUTED', entityType: 'harvest', entityId: harvest.id, details: { decision: d.decision, ...summary }, ip: req.ip },
        conn
      );

      return { harvest_id: harvest.id, decision: d.decision, ...summary };
    });

    res.json({ success: true, result: outcome });
  })
);

router.get(
  '/deliveries',
  authenticate,
  asyncHandler(async (req, res) => {
    const isAdmin = ['admin', 'super_admin'].includes(req.user.role);
    const deliveries = await query(
      `SELECT dr.*, u.full_name AS customer_name, h.harvest_code, o.order_code
       FROM delivery_records dr
       JOIN users u ON u.id = dr.customer_id
       LEFT JOIN harvests h ON h.id = dr.harvest_id
       LEFT JOIN orders o ON o.id = dr.order_id
       ${isAdmin ? '' : 'WHERE dr.customer_id = ?'}
       ORDER BY dr.created_at DESC`,
      isAdmin ? [] : [req.user.id]
    );
    res.json({ success: true, deliveries });
  })
);

router.put(
  '/admin/deliveries/:id/status',
  authenticate,
  requireRole('admin', 'super_admin'),
  asyncHandler(async (req, res) => {
    const allowed = ['requested', 'scheduled', 'packed', 'in_transit', 'ready_for_pickup', 'delivered', 'cancelled'];
    if (!allowed.includes(req.body.status)) throw new AppError('Invalid delivery status', 400);
    const [del] = await query('SELECT * FROM delivery_records WHERE id = ?', [req.params.id]);
    if (!del) throw new AppError('Delivery record not found', 404);

    await query('UPDATE delivery_records SET status = ? WHERE id = ?', [req.body.status, del.id]);
    await createNotification({
      userId: del.customer_id,
      type: 'delivery_update',
      title: `Delivery ${del.tracking_code}: ${req.body.status.replace(/_/g, ' ')}`,
      message: `Your crop delivery status has been updated to "${req.body.status.replace(/_/g, ' ')}".`,
      link: '/harvests',
    });
    res.json({ success: true, id: del.id, status: req.body.status });
  })
);

module.exports = router;
