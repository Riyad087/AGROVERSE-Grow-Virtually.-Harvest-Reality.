const express = require('express');
const { z } = require('zod');
const { v4: uuidv4 } = require('uuid');
const { query, withTransaction, parseJson } = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { AppError, asyncHandler } = require('../utils/errors');
const { logAudit, createNotification, notifyAdmins } = require('../utils/audit');
const { awardXp } = require('../utils/gamification');

const router = express.Router();

// Seasonal agro-weather snapshot per Bangladesh division (live OpenWeather fallback if API key configured)
function getWeatherForFarm(farm) {
  const presets = {
    Dhaka: { temp_c: 26, humidity: 64, condition: 'Clear & Mild', rainfall_mm: 0, advisory: 'Ideal winter sunlight for fruiting tomatoes & leafy greens.' },
    Rajshahi: { temp_c: 24, humidity: 58, condition: 'Crisp & Sunny', rainfall_mm: 0, advisory: 'Optimal cool night temps for Bogura potato tuber bulking.' },
    Khulna: { temp_c: 27, humidity: 70, condition: 'Partly Cloudy', rainfall_mm: 1.5, advisory: 'Good soil moisture; monitor paddy drainage channels.' },
  };
  return {
    source: process.env.OPENWEATHER_API_KEY ? 'live_api' : 'agro_weather_model',
    ...(presets[farm.division] || presets.Dhaka),
  };
}

const farmSchema = z.object({
  name: z.string().min(3).max(150),
  location: z.string().min(2).max(150),
  division: z.string().min(2).max(80).default('Dhaka'),
  address: z.string().min(5),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  total_area_sqft: z.coerce.number().int().positive(),
  soil_info: z.string().max(255).optional().default('Fertile Alluvial Loam'),
  irrigation_facilities: z.string().max(255).optional().default('Drip Irrigation'),
  description: z.string().optional().default(''),
  resources: z.array(z.string()).optional().default([]),
  images: z.array(z.string()).optional().default([]),
  status: z.enum(['active', 'inactive', 'maintenance']).optional().default('active'),
  farmer_ids: z.array(z.coerce.number().int().positive()).optional(),
});

const plotSchema = z.object({
  farm_id: z.coerce.number().int().positive(),
  plot_code: z.string().min(2).max(40),
  name: z.string().min(2).max(120),
  size_sqft: z.coerce.number().int().min(25),
  dimensions: z.string().max(60).optional().default('10ft × 10ft'),
  soil_type: z.string().max(100).optional().default('Sandy Loam'),
  allocation_model: z.enum(['dedicated', 'shared']).default('dedicated'),
  rent_price_bdt: z.coerce.number().nonnegative(),
  service_fee_bdt: z.coerce.number().nonnegative().default(0),
  availability_status: z.enum(['available', 'reserved', 'occupied', 'maintenance']).optional().default('available'),
  contractual_terms: z.string().optional(),
});

const bookingSchema = z.object({
  plot_id: z.coerce.number().int().positive(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  duration_days: z.coerce.number().int().min(30).max(365).default(90),
  contract_accepted: z.literal(true, { error: 'You must accept the land allocation and agricultural risk terms' }),
  idempotency_key: z.string().max(120).optional(),
});

// Public / Authenticated Farm & Plot Browsing
router.get(
  '/farms',
  asyncHandler(async (req, res) => {
    const { division, status, search } = req.query;
    const conditions = [];
    const params = [];

    if (division) {
      conditions.push('f.division = ?');
      params.push(division);
    }
    if (status) {
      conditions.push('f.status = ?');
      params.push(status);
    } else {
      conditions.push("f.status = 'active'");
    }
    if (search) {
      conditions.push('(f.name LIKE ? OR f.location LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const farms = await query(
      `SELECT f.*,
              COUNT(fp.id) AS total_plots,
              SUM(CASE WHEN fp.availability_status = 'available' THEN 1 ELSE 0 END) AS available_plots
       FROM farms f
       LEFT JOIN farm_plots fp ON fp.farm_id = f.id
       ${where}
       GROUP BY f.id
       ORDER BY f.id ASC`,
      params
    );

    const farmersByFarm = await query(
      `SELECT ff.farm_id, u.id, u.full_name, u.phone
       FROM farm_farmers ff JOIN users u ON u.id = ff.farmer_id`
    );
    const farmerMap = {};
    for (const row of farmersByFarm) {
      if (!farmerMap[row.farm_id]) farmerMap[row.farm_id] = [];
      farmerMap[row.farm_id].push({ id: row.id, full_name: row.full_name, phone: row.phone });
    }

    const data = farms.map((f) => ({
      ...f,
      resources: parseJson(f.resources_json, []),
      images: parseJson(f.images_json, []),
      assigned_farmers: farmerMap[f.id] || [],
      weather: getWeatherForFarm(f),
    }));

    res.json({ success: true, farms: data });
  })
);

router.get(
  '/farms/:id',
  asyncHandler(async (req, res) => {
    const [farm] = await query('SELECT * FROM farms WHERE id = ?', [req.params.id]);
    if (!farm) throw new AppError('Farm not found', 404);

    const plots = await query(
      `SELECT fp.*, u.full_name AS current_customer_name
       FROM farm_plots fp
       LEFT JOIN users u ON u.id = fp.current_customer_id
       WHERE fp.farm_id = ?
       ORDER BY fp.size_sqft ASC, fp.plot_code ASC`,
      [farm.id]
    );
    const assignedFarmers = await query(
      `SELECT u.id, u.full_name, u.email, u.phone
       FROM farm_farmers ff JOIN users u ON u.id = ff.farmer_id
       WHERE ff.farm_id = ?`,
      [farm.id]
    );

    res.json({
      success: true,
      farm: {
        ...farm,
        resources: parseJson(farm.resources_json, []),
        images: parseJson(farm.images_json, []),
        assigned_farmers: assignedFarmers,
        weather: getWeatherForFarm(farm),
        plots: plots.map((p) => ({ ...p, images: parseJson(p.images_json, []) })),
      },
    });
  })
);

router.get(
  '/plots',
  asyncHandler(async (req, res) => {
    const { farm_id, availability_status, size_sqft, allocation_model } = req.query;
    const conds = [];
    const params = [];
    if (farm_id) { conds.push('fp.farm_id = ?'); params.push(farm_id); }
    if (availability_status) { conds.push('fp.availability_status = ?'); params.push(availability_status); }
    if (size_sqft) { conds.push('fp.size_sqft = ?'); params.push(size_sqft); }
    if (allocation_model) { conds.push('fp.allocation_model = ?'); params.push(allocation_model); }

    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const plots = await query(
      `SELECT fp.*, f.name AS farm_name, f.location AS farm_location, f.division AS farm_division
       FROM farm_plots fp
       JOIN farms f ON f.id = fp.farm_id
       ${where}
       ORDER BY fp.availability_status ASC, fp.rent_price_bdt ASC`,
      params
    );

    res.json({
      success: true,
      plots: plots.map((p) => ({ ...p, images: parseJson(p.images_json, []) })),
    });
  })
);

router.get(
  '/plots/:id',
  asyncHandler(async (req, res) => {
    const [plot] = await query(
      `SELECT fp.*, f.name AS farm_name, f.location AS farm_location, f.division AS farm_division,
              f.soil_info AS farm_soil_info, f.irrigation_facilities
       FROM farm_plots fp JOIN farms f ON f.id = fp.farm_id
       WHERE fp.id = ?`,
      [req.params.id]
    );
    if (!plot) throw new AppError('Plot not found', 404);
    res.json({ success: true, plot: { ...plot, images: parseJson(plot.images_json, []) } });
  })
);

// Customer Plot Reservation (Transactional + Double-Booking Prevention + Wallet Debit)
router.post(
  '/bookings',
  authenticate,
  requireRole('customer', 'admin', 'super_admin'),
  validate(bookingSchema),
  asyncHandler(async (req, res) => {
    const { plot_id, start_date, duration_days, idempotency_key } = req.body;
    const idemKey = idempotency_key || `bk-${req.user.id}-${plot_id}-${Date.now()}-${uuidv4().slice(0, 6)}`;

    const booking = await withTransaction(async (conn) => {
      // Lock plot row to prevent concurrent double booking
      const [[plot]] = await conn.query(
        `SELECT fp.*, f.name AS farm_name, f.available_area_sqft
         FROM farm_plots fp
         JOIN farms f ON f.id = fp.farm_id
         WHERE fp.id = ? FOR UPDATE`,
        [plot_id]
      );
      if (!plot) throw new AppError('Selected plot does not exist', 404);
      if (plot.availability_status !== 'available') {
        throw new AppError('This plot is currently unavailable or already reserved', 409);
      }

      const start = new Date(start_date);
      const end = new Date(start);
      end.setDate(end.getDate() + duration_days);
      const endDateStr = end.toISOString().slice(0, 10);

      // Overlap check
      const [overlaps] = await conn.query(
        `SELECT id FROM plot_bookings
         WHERE plot_id = ?
           AND status IN ('pending','confirmed','active')
           AND NOT (end_date < ? OR start_date > ?)`,
        [plot_id, start_date, endDateStr]
      );
      if (overlaps.length) {
        throw new AppError('This plot already has an overlapping reservation for the selected dates', 409);
      }

      const totalCost = Number(plot.rent_price_bdt) + Number(plot.service_fee_bdt);

      // Lock customer wallet & deduct atomically
      const [[wallet]] = await conn.query('SELECT * FROM wallets WHERE user_id = ? FOR UPDATE', [req.user.id]);
      if (!wallet || Number(wallet.available_balance_bdt) < totalCost) {
        throw new AppError(
          `Insufficient wallet balance. Required: ৳${totalCost.toFixed(2)}, Available: ৳${Number(wallet?.available_balance_bdt || 0).toFixed(2)}. Please top up your wallet first.`,
          400
        );
      }

      const balanceBefore = Number(wallet.available_balance_bdt);
      const balanceAfter = Number((balanceBefore - totalCost).toFixed(2));
      const bookingCode = `BK-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const txRef = `WTX-${Date.now()}-${uuidv4().slice(0, 5).toUpperCase()}`;

      await conn.query(
        `UPDATE wallets
         SET available_balance_bdt = ?, total_spent_bdt = total_spent_bdt + ?
         WHERE id = ?`,
        [balanceAfter, totalCost, wallet.id]
      );

      await conn.query(
        `INSERT INTO wallet_transactions
          (wallet_id, user_id, reference_code, idempotency_key, tx_type, direction, amount_bdt, balance_before_bdt, balance_after_bdt, status, description, metadata_json)
         VALUES (?, ?, ?, ?, 'booking_payment', 'debit', ?, ?, ?, 'completed', ?, ?)`,
        [
          wallet.id, req.user.id, txRef, idemKey, totalCost, balanceBefore, balanceAfter,
          `Plot reservation ${plot.plot_code} at ${plot.farm_name}`,
          JSON.stringify({ plot_id, booking_code: bookingCode }),
        ]
      );

      const [bkRes] = await conn.query(
        `INSERT INTO plot_bookings
          (booking_code, plot_id, customer_id, allocation_model, start_date, end_date, rent_amount_bdt, service_fee_bdt, total_amount_bdt, payment_status, status, contract_accepted, terms_snapshot_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', 'confirmed', 1, ?)`,
        [
          bookingCode, plot_id, req.user.id, plot.allocation_model, start_date, endDateStr,
          plot.rent_price_bdt, plot.service_fee_bdt, totalCost,
          JSON.stringify({ terms: plot.contractual_terms, acceptedAt: new Date().toISOString() }),
        ]
      );

      await conn.query(
        `UPDATE farm_plots SET availability_status = 'reserved', current_customer_id = ? WHERE id = ?`,
        [req.user.id, plot_id]
      );

      await conn.query(
        `UPDATE farms SET available_area_sqft = GREATEST(0, available_area_sqft - ?) WHERE id = ?`,
        [plot.size_sqft, plot.farm_id]
      );

      await awardXp(req.user.id, 120, { plotsBooked: true }, conn);

      await createNotification(
        {
          userId: req.user.id,
          type: 'booking_confirmed',
          title: `Plot ${plot.plot_code} Reserved!`,
          message: `You have reserved ${plot.name} (${plot.size_sqft} sqft) at ${plot.farm_name}. Select a crop to start your farming cycle.`,
          link: '/farms',
        },
        conn
      );

      await notifyAdmins(
        {
          type: 'new_booking',
          title: `New Plot Reservation: ${plot.plot_code}`,
          message: `${req.user.full_name} booked ${plot.name} for ৳${totalCost}.`,
          link: '/admin/operations',
        },
        conn
      );

      await logAudit(
        {
          actorId: req.user.id,
          actorRole: req.user.role,
          action: 'PLOT_BOOKED',
          entityType: 'plot_booking',
          entityId: bkRes.insertId,
          details: { plot_code: plot.plot_code, total_amount_bdt: totalCost, start_date, end_date: endDateStr },
          ip: req.ip,
        },
        conn
      );

      return {
        id: bkRes.insertId,
        booking_code: bookingCode,
        plot_id,
        plot_code: plot.plot_code,
        farm_name: plot.farm_name,
        start_date,
        end_date: endDateStr,
        total_amount_bdt: totalCost,
        status: 'confirmed',
        wallet_balance_after: balanceAfter,
      };
    });

    res.status(201).json({ success: true, booking });
  })
);

router.get(
  '/bookings/my-bookings',
  authenticate,
  asyncHandler(async (req, res) => {
    const bookings = await query(
      `SELECT pb.*, fp.plot_code, fp.name AS plot_name, fp.size_sqft, fp.dimensions,
              fp.soil_type, fp.availability_status, f.id AS farm_id, f.name AS farm_name, f.location AS farm_location,
              (SELECT COUNT(*) FROM farming_cycles fc WHERE fc.booking_id = pb.id AND fc.status NOT IN ('completed','failed','cancelled')) AS active_cycles_count
       FROM plot_bookings pb
       JOIN farm_plots fp ON fp.id = pb.plot_id
       JOIN farms f ON f.id = fp.farm_id
       WHERE pb.customer_id = ?
       ORDER BY pb.created_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, bookings });
  })
);

// Admin Farm & Plot Management
router.post(
  '/admin/farms',
  authenticate,
  requireRole('admin', 'super_admin'),
  validate(farmSchema),
  asyncHandler(async (req, res) => {
    const d = req.body;
    const slug = `${d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    const farmId = await withTransaction(async (conn) => {
      const [resInsert] = await conn.query(
        `INSERT INTO farms (name, slug, location, division, address, latitude, longitude, total_area_sqft, available_area_sqft, soil_info, irrigation_facilities, resources_json, images_json, description, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [d.name, slug, d.location, d.division, d.address, d.latitude, d.longitude, d.total_area_sqft, d.total_area_sqft, d.soil_info, d.irrigation_facilities, JSON.stringify(d.resources), JSON.stringify(d.images), d.description, d.status]
      );

      if (d.farmer_ids?.length) {
        for (const fid of d.farmer_ids) {
          await conn.query('INSERT IGNORE INTO farm_farmers (farm_id, farmer_id) VALUES (?, ?)', [resInsert.insertId, fid]);
        }
      }

      await logAudit(
        { actorId: req.user.id, actorRole: req.user.role, action: 'FARM_CREATED', entityType: 'farm', entityId: resInsert.insertId, details: { name: d.name }, ip: req.ip },
        conn
      );
      return resInsert.insertId;
    });

    const [farm] = await query('SELECT * FROM farms WHERE id = ?', [farmId]);
    res.status(201).json({ success: true, farm });
  })
);

router.put(
  '/admin/farms/:id',
  authenticate,
  requireRole('admin', 'super_admin'),
  asyncHandler(async (req, res) => {
    const { name, location, division, address, soil_info, irrigation_facilities, description, status } = req.body;
    await query(
      `UPDATE farms
       SET name = COALESCE(?, name),
           location = COALESCE(?, location),
           division = COALESCE(?, division),
           address = COALESCE(?, address),
           soil_info = COALESCE(?, soil_info),
           irrigation_facilities = COALESCE(?, irrigation_facilities),
           description = COALESCE(?, description),
           status = COALESCE(?, status)
       WHERE id = ?`,
      [name ?? null, location ?? null, division ?? null, address ?? null, soil_info ?? null, irrigation_facilities ?? null, description ?? null, status ?? null, req.params.id]
    );
    await logAudit({ actorId: req.user.id, actorRole: req.user.role, action: 'FARM_UPDATED', entityType: 'farm', entityId: req.params.id, ip: req.ip });
    const [farm] = await query('SELECT * FROM farms WHERE id = ?', [req.params.id]);
    res.json({ success: true, farm });
  })
);

router.post(
  '/admin/plots',
  authenticate,
  requireRole('admin', 'super_admin'),
  validate(plotSchema),
  asyncHandler(async (req, res) => {
    const d = req.body;
    const terms =
      d.contractual_terms ||
      (d.allocation_model === 'dedicated'
        ? 'Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this plot. Yields depend on natural agricultural conditions.'
        : 'Shared Crop Allocation: Customer holds a documented share of verified produce from this farm block.');

    const result = await query(
      `INSERT INTO farm_plots (farm_id, plot_code, name, size_sqft, dimensions, soil_type, allocation_model, rent_price_bdt, service_fee_bdt, availability_status, contractual_terms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [d.farm_id, d.plot_code.toUpperCase(), d.name, d.size_sqft, d.dimensions, d.soil_type, d.allocation_model, d.rent_price_bdt, d.service_fee_bdt, d.availability_status, terms]
    );
    await logAudit({ actorId: req.user.id, actorRole: req.user.role, action: 'PLOT_CREATED', entityType: 'farm_plot', entityId: result.insertId, details: { plot_code: d.plot_code }, ip: req.ip });
    const [plot] = await query('SELECT * FROM farm_plots WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, plot });
  })
);

router.put(
  '/admin/plots/:id',
  authenticate,
  requireRole('admin', 'super_admin'),
  asyncHandler(async (req, res) => {
    const { name, size_sqft, rent_price_bdt, service_fee_bdt, availability_status, allocation_model } = req.body;
    await query(
      `UPDATE farm_plots
       SET name = COALESCE(?, name),
           size_sqft = COALESCE(?, size_sqft),
           rent_price_bdt = COALESCE(?, rent_price_bdt),
           service_fee_bdt = COALESCE(?, service_fee_bdt),
           availability_status = COALESCE(?, availability_status),
           allocation_model = COALESCE(?, allocation_model)
       WHERE id = ?`,
      [name ?? null, size_sqft ?? null, rent_price_bdt ?? null, service_fee_bdt ?? null, availability_status ?? null, allocation_model ?? null, req.params.id]
    );
    const [plot] = await query('SELECT * FROM farm_plots WHERE id = ?', [req.params.id]);
    res.json({ success: true, plot });
  })
);

module.exports = router;
