const express = require('express');
const { z } = require('zod');
const { v4: uuidv4 } = require('uuid');
const { query, withTransaction, parseJson } = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { AppError, asyncHandler } = require('../utils/errors');
const { logAudit, createNotification } = require('../utils/audit');
const { awardXp } = require('../utils/gamification');

const router = express.Router();

const orderSchema = z.object({
  items: z
    .array(
      z.object({
        listing_id: z.coerce.number().int().positive(),
        quantity_kg: z.coerce.number().positive(),
      })
    )
    .min(1),
  fulfillment_type: z.enum(['delivery', 'farm_pickup']).default('delivery'),
  delivery_address: z.string().max(400).optional(),
  payment_method: z.enum(['wallet', 'bkash', 'nagad', 'sslcommerz', 'manual']).default('wallet'),
  notes: z.string().max(300).optional(),
});

const reviewSchema = z.object({
  order_id: z.coerce.number().int().positive(),
  listing_id: z.coerce.number().int().positive(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(500).optional().default(''),
});

router.get(
  '/marketplace',
  asyncHandler(async (req, res) => {
    const { search, category, division, min_price, max_price, owner_type, sort } = req.query;
    const conds = ["ml.status = 'active'", 'ml.available_quantity_kg > 0'];
    const params = [];

    if (search) {
      conds.push('(ml.title LIKE ? OR ml.description LIKE ? OR c.name LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (category) { conds.push('ml.category = ?'); params.push(category); }
    if (division) { conds.push('ml.division = ?'); params.push(division); }
    if (min_price) { conds.push('ml.price_per_kg >= ?'); params.push(Number(min_price)); }
    if (max_price) { conds.push('ml.price_per_kg <= ?'); params.push(Number(max_price)); }
    if (owner_type === 'agroverse') conds.push('ml.is_agroverse_owned = 1');
    if (owner_type === 'customer') conds.push('ml.is_agroverse_owned = 0');

    let orderBy = 'ml.created_at DESC';
    if (sort === 'price_asc') orderBy = 'ml.price_per_kg ASC';
    if (sort === 'price_desc') orderBy = 'ml.price_per_kg DESC';

    const listings = await query(
      `SELECT ml.*, c.name AS crop_name, u.full_name AS seller_name, u.is_verified_seller,
              COALESCE(AVG(r.rating), 5) AS avg_rating, COUNT(r.id) AS review_count
       FROM marketplace_listings ml
       JOIN crops c ON c.id = ml.crop_id
       JOIN users u ON u.id = ml.seller_id
       LEFT JOIN reviews r ON r.listing_id = ml.id
       WHERE ${conds.join(' AND ')}
       GROUP BY ml.id
       ORDER BY ${orderBy}`,
      params
    );

    res.json({
      success: true,
      listings: listings.map((l) => ({
        ...l,
        images: parseJson(l.images_json, []),
        avg_rating: Number(Number(l.avg_rating).toFixed(1)),
      })),
    });
  })
);

router.get(
  '/marketplace/:id',
  asyncHandler(async (req, res) => {
    const [listing] = await query(
      `SELECT ml.*, c.name AS crop_name, u.full_name AS seller_name, u.division AS seller_division, u.is_verified_seller
       FROM marketplace_listings ml
       JOIN crops c ON c.id = ml.crop_id
       JOIN users u ON u.id = ml.seller_id
       WHERE ml.id = ?`,
      [req.params.id]
    );
    if (!listing) throw new AppError('Marketplace listing not found', 404);

    const reviews = await query(
      `SELECT r.*, u.full_name AS reviewer_name
       FROM reviews r JOIN users u ON u.id = r.reviewer_id
       WHERE r.listing_id = ?
       ORDER BY r.created_at DESC`,
      [listing.id]
    );

    res.json({
      success: true,
      listing: {
        ...listing,
        images: parseJson(listing.images_json, []),
        reviews,
      },
    });
  })
);

// Place marketplace order (atomic inventory check to prevent overselling + wallet settlement + commission)
router.post(
  '/orders',
  authenticate,
  validate(orderSchema),
  asyncHandler(async (req, res) => {
    const { items, fulfillment_type, delivery_address, payment_method, notes } = req.body;

    const order = await withTransaction(async (conn) => {
      // Load configurable commission & delivery fee
      const [settingsRows] = await conn.query(
        "SELECT setting_key, setting_value FROM system_settings WHERE setting_key IN ('platform_commission_percent', 'delivery_base_fee_bdt')"
      );
      const settings = Object.fromEntries(settingsRows.map((r) => [r.setting_key, Number(r.setting_value)]));
      const commissionPct = settings.platform_commission_percent ?? 5;
      const deliveryFee = fulfillment_type === 'delivery' ? (settings.delivery_base_fee_bdt ?? 80) : 0;

      let subtotal = 0;
      const resolvedItems = [];

      for (const item of items) {
        // Lock listing and backing inventory to guarantee zero overselling
        const [[listing]] = await conn.query(
          `SELECT ml.*, c.name AS crop_name, i.available_quantity_kg AS inv_avail
           FROM marketplace_listings ml
           JOIN crops c ON c.id = ml.crop_id
           JOIN inventory i ON i.id = ml.inventory_id
           WHERE ml.id = ? FOR UPDATE`,
          [item.listing_id]
        );
        if (!listing || listing.status !== 'active') {
          throw new AppError(`Listing #${item.listing_id} is no longer available`, 400);
        }
        const avail = Math.min(Number(listing.available_quantity_kg), Number(listing.inv_avail));
        if (item.quantity_kg > avail) {
          throw new AppError(`Only ${avail} kg available for "${listing.title}"`, 409);
        }
        const lineSub = Number((item.quantity_kg * Number(listing.price_per_kg)).toFixed(2));
        subtotal = Number((subtotal + lineSub).toFixed(2));
        resolvedItems.push({ listing, quantity_kg: item.quantity_kg, lineSub });
      }

      const commission = Number(((subtotal * commissionPct) / 100).toFixed(2));
      const totalAmount = Number((subtotal + deliveryFee).toFixed(2));
      const orderCode = `ORD-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;

      // Debit buyer wallet (for wallet checkout)
      if (payment_method === 'wallet') {
        const [[buyerWallet]] = await conn.query('SELECT * FROM wallets WHERE user_id = ? FOR UPDATE', [req.user.id]);
        if (!buyerWallet || Number(buyerWallet.available_balance_bdt) < totalAmount) {
          throw new AppError(
            `Insufficient wallet balance. Required: ৳${totalAmount}, Available: ৳${Number(buyerWallet?.available_balance_bdt || 0).toFixed(2)}`,
            400
          );
        }
        const bBefore = Number(buyerWallet.available_balance_bdt);
        const bAfter = Number((bBefore - totalAmount).toFixed(2));
        await conn.query(
          'UPDATE wallets SET available_balance_bdt = ?, total_spent_bdt = total_spent_bdt + ? WHERE id = ?',
          [bAfter, totalAmount, buyerWallet.id]
        );
        await conn.query(
          `INSERT INTO wallet_transactions
            (wallet_id, user_id, reference_code, idempotency_key, tx_type, direction, amount_bdt, balance_before_bdt, balance_after_bdt, status, description)
           VALUES (?, ?, ?, ?, 'marketplace_purchase', 'debit', ?, ?, ?, 'completed', ?)`,
          [buyerWallet.id, req.user.id, `WTX-${Date.now()}-${uuidv4().slice(0, 4)}`, `ord-${orderCode}`, totalAmount, bBefore, bAfter, `Marketplace purchase ${orderCode}`]
        );
      }

      const [ordRes] = await conn.query(
        `INSERT INTO orders
          (order_code, buyer_id, subtotal_bdt, delivery_fee_bdt, commission_bdt, total_amount_bdt, payment_method, payment_status, fulfillment_type, delivery_address, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderCode,
          req.user.id,
          subtotal,
          deliveryFee,
          commission,
          totalAmount,
          payment_method,
          payment_method === 'wallet' ? 'paid' : 'pending',
          fulfillment_type,
          delivery_address || req.user.address || 'Dhaka, Bangladesh',
          payment_method === 'wallet' ? 'confirmed' : 'pending',
          notes || null,
        ]
      );

      for (const { listing, quantity_kg, lineSub } of resolvedItems) {
        await conn.query(
          `INSERT INTO order_items (order_id, listing_id, inventory_id, seller_id, crop_name, quantity_kg, unit_price_bdt, subtotal_bdt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [ordRes.insertId, listing.id, listing.inventory_id, listing.seller_id, listing.crop_name, quantity_kg, listing.price_per_kg, lineSub]
        );

        const newQty = Number((Number(listing.available_quantity_kg) - quantity_kg).toFixed(2));
        await conn.query(
          "UPDATE marketplace_listings SET available_quantity_kg = ?, status = IF(? <= 0, 'sold_out', 'active') WHERE id = ?",
          [Math.max(0, newQty), newQty, listing.id]
        );
        await conn.query(
          "UPDATE inventory SET available_quantity_kg = GREATEST(0, available_quantity_kg - ?), status = IF(available_quantity_kg - ? <= 0, 'depleted', 'active') WHERE id = ?",
          [quantity_kg, quantity_kg, listing.inventory_id]
        );

        // Credit seller wallet net of platform commission (if paid & seller is customer)
        if (payment_method === 'wallet' && !listing.is_agroverse_owned && listing.seller_id !== req.user.id) {
          const sellerNet = Number((lineSub * (1 - commissionPct / 100)).toFixed(2));
          const [[sellerWallet]] = await conn.query('SELECT * FROM wallets WHERE user_id = ? FOR UPDATE', [listing.seller_id]);
          if (sellerWallet) {
            const sBefore = Number(sellerWallet.available_balance_bdt);
            const sAfter = Number((sBefore + sellerNet).toFixed(2));
            await conn.query(
              'UPDATE wallets SET available_balance_bdt = ?, total_earned_bdt = total_earned_bdt + ? WHERE id = ?',
              [sAfter, sellerNet, sellerWallet.id]
            );
            await conn.query(
              `INSERT INTO wallet_transactions
                (wallet_id, user_id, reference_code, idempotency_key, tx_type, direction, amount_bdt, balance_before_bdt, balance_after_bdt, status, description)
               VALUES (?, ?, ?, ?, 'marketplace_sale', 'credit', ?, ?, ?, 'completed', ?)`,
              [sellerWallet.id, listing.seller_id, `WTX-SALE-${Date.now()}-${uuidv4().slice(0, 4)}`, `sale-${orderCode}-${listing.id}`, sellerNet, sBefore, sAfter, `Marketplace sale ${orderCode} (${quantity_kg} kg ${listing.crop_name}, net of ${commissionPct}% fee)`]
            );
            await createNotification(
              {
                userId: listing.seller_id,
                type: 'marketplace_sale',
                title: `Sold ${quantity_kg} kg ${listing.crop_name}!`,
                message: `৳${sellerNet} credited to your wallet from order ${orderCode}.`,
                link: '/wallet',
              },
              conn
            );
          }
        }
      }

      // Create delivery record
      const trackingCode = `TRK-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
      await conn.query(
        `INSERT INTO delivery_records (tracking_code, order_id, customer_id, delivery_type, recipient_name, recipient_phone, address, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'requested')`,
        [trackingCode, ordRes.insertId, req.user.id, fulfillment_type === 'farm_pickup' ? 'farm_pickup' : 'home_delivery', req.user.full_name, req.user.phone || '', delivery_address || req.user.address || 'Farm Pickup']
      );

      await awardXp(req.user.id, 80, { marketplaceTrade: true }, conn);
      await createNotification(
        {
          userId: req.user.id,
          type: 'order_placed',
          title: `Order ${orderCode} Confirmed!`,
          message: `Total ৳${totalAmount} (${resolvedItems.length} item(s)). Tracking: ${trackingCode}.`,
          link: '/marketplace',
        },
        conn
      );

      await logAudit(
        { actorId: req.user.id, actorRole: req.user.role, action: 'ORDER_PLACED', entityType: 'order', entityId: ordRes.insertId, details: { orderCode, totalAmount, commission }, ip: req.ip },
        conn
      );

      return { id: ordRes.insertId, order_code: orderCode, total_amount_bdt: totalAmount, tracking_code: trackingCode, status: payment_method === 'wallet' ? 'confirmed' : 'pending' };
    });

    res.status(201).json({ success: true, order });
  })
);

router.get(
  '/orders',
  authenticate,
  asyncHandler(async (req, res) => {
    const isAdmin = ['admin', 'super_admin'].includes(req.user.role);
    const orders = await query(
      `SELECT o.*, u.full_name AS buyer_name, dr.tracking_code, dr.status AS delivery_status
       FROM orders o
       JOIN users u ON u.id = o.buyer_id
       LEFT JOIN delivery_records dr ON dr.order_id = o.id
       ${isAdmin ? '' : 'WHERE o.buyer_id = ?'}
       ORDER BY o.created_at DESC`,
      isAdmin ? [] : [req.user.id]
    );

    const orderIds = orders.map((o) => o.id);
    let itemsMap = {};
    if (orderIds.length) {
      const items = await query(`SELECT * FROM order_items WHERE order_id IN (${orderIds.map(() => '?').join(',')})`, orderIds);
      for (const it of items) {
        if (!itemsMap[it.order_id]) itemsMap[it.order_id] = [];
        itemsMap[it.order_id].push(it);
      }
    }

    res.json({
      success: true,
      orders: orders.map((o) => ({ ...o, items: itemsMap[o.id] || [] })),
    });
  })
);

router.put(
  '/admin/orders/:id/status',
  authenticate,
  requireRole('admin', 'super_admin'),
  asyncHandler(async (req, res) => {
    const allowed = ['pending', 'confirmed', 'processing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled', 'refunded'];
    if (!allowed.includes(req.body.status)) throw new AppError('Invalid order status', 400);
    const [order] = await query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (!order) throw new AppError('Order not found', 404);

    await query('UPDATE orders SET status = ? WHERE id = ?', [req.body.status, order.id]);
    await createNotification({
      userId: order.buyer_id,
      type: 'order_status',
      title: `Order ${order.order_code}: ${req.body.status.replace(/_/g, ' ')}`,
      message: `Your marketplace order status changed to "${req.body.status.replace(/_/g, ' ')}".`,
      link: '/marketplace',
    });
    res.json({ success: true, id: order.id, status: req.body.status });
  })
);

router.post(
  '/marketplace/reviews',
  authenticate,
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const { order_id, listing_id, rating, comment } = req.body;
    const [item] = await query(
      `SELECT oi.*, o.buyer_id, o.status
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
       WHERE oi.order_id = ? AND oi.listing_id = ?`,
      [order_id, listing_id]
    );
    if (!item || item.buyer_id !== req.user.id) {
      throw new AppError('You can only review products you purchased', 403);
    }

    await query(
      `INSERT INTO reviews (order_id, listing_id, reviewer_id, seller_id, rating, comment)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment)`,
      [order_id, listing_id, req.user.id, item.seller_id, rating, comment]
    );
    res.status(201).json({ success: true, message: 'Review saved' });
  })
);

module.exports = router;
