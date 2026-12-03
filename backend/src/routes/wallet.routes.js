const express = require('express');
const { z } = require('zod');
const { v4: uuidv4 } = require('uuid');
const { query, withTransaction } = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { AppError, asyncHandler } = require('../utils/errors');
const { logAudit, createNotification, notifyAdmins } = require('../utils/audit');

const router = express.Router();

const depositSchema = z.object({
  amount_bdt: z.coerce.number().min(100).max(500000),
  gateway: z.enum(['bkash', 'nagad', 'sslcommerz', 'manual']),
  external_tx_id: z.string().min(3).max(120).optional(),
  sender_account: z.string().max(80).optional(),
  idempotency_key: z.string().max(120).optional(),
});

router.get(
  '/wallet',
  authenticate,
  asyncHandler(async (req, res) => {
    const [wallet] = await query('SELECT * FROM wallets WHERE user_id = ?', [req.user.id]);
    const payments = await query(
      'SELECT * FROM payment_records WHERE user_id = ? ORDER BY created_at DESC LIMIT 15',
      [req.user.id]
    );
    const settingsRows = await query(
      "SELECT setting_key, setting_value FROM system_settings WHERE category = 'payments'"
    );
    const paymentConfig = Object.fromEntries(settingsRows.map((s) => [s.setting_key, s.setting_value]));

    res.json({
      success: true,
      wallet: wallet || { available_balance_bdt: 0, pending_balance_bdt: 0, total_deposited_bdt: 0, total_spent_bdt: 0, total_earned_bdt: 0 },
      payments,
      paymentConfig,
    });
  })
);

router.get(
  '/wallet/transactions',
  authenticate,
  asyncHandler(async (req, res) => {
    const limit = Math.min(100, Number(req.query.limit) || 50);
    const transactions = await query(
      `SELECT * FROM wallet_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
      [req.user.id, limit]
    );
    res.json({ success: true, transactions });
  })
);

// Deposit to wallet (supports bKash/Nagad/Manual verification + SSLCommerz sandbox instant credit with idempotency)
router.post(
  '/wallet/deposit',
  authenticate,
  validate(depositSchema),
  asyncHandler(async (req, res) => {
    const { amount_bdt, gateway, external_tx_id, sender_account, idempotency_key } = req.body;
    const idemKey = idempotency_key || `dep-${req.user.id}-${gateway}-${Date.now()}-${uuidv4().slice(0, 6)}`;

    // Idempotency replay check
    const existing = await query('SELECT * FROM payment_records WHERE idempotency_key = ?', [idemKey]);
    if (existing.length) {
      return res.json({ success: true, payment: existing[0], idempotent_replay: true });
    }

    const result = await withTransaction(async (conn) => {
      const [[wallet]] = await conn.query('SELECT * FROM wallets WHERE user_id = ? FOR UPDATE', [req.user.id]);
      if (!wallet) throw new AppError('Wallet not found', 404);

      const [[sslSetting]] = await conn.query("SELECT setting_value FROM system_settings WHERE setting_key = 'sslcommerz_mode'");
      const instantSandbox = gateway === 'sslcommerz' && (sslSetting?.setting_value || 'sandbox') === 'sandbox';

      if (instantSandbox) {
        const balBefore = Number(wallet.available_balance_bdt);
        const balAfter = Number((balBefore + amount_bdt).toFixed(2));
        const txRef = `WTX-SSL-${Date.now()}-${uuidv4().slice(0, 4).toUpperCase()}`;
        const extId = external_tx_id || `SSL-${Date.now()}`;

        await conn.query(
          'UPDATE wallets SET available_balance_bdt = ?, total_deposited_bdt = total_deposited_bdt + ? WHERE id = ?',
          [balAfter, amount_bdt, wallet.id]
        );
        const [wtx] = await conn.query(
          `INSERT INTO wallet_transactions
            (wallet_id, user_id, reference_code, idempotency_key, tx_type, direction, amount_bdt, balance_before_bdt, balance_after_bdt, status, description)
           VALUES (?, ?, ?, ?, 'deposit', 'credit', ?, ?, ?, 'completed', ?)`,
          [wallet.id, req.user.id, txRef, idemKey, amount_bdt, balBefore, balAfter, `SSLCommerz Sandbox Instant Deposit (${extId})`]
        );
        const [payRes] = await conn.query(
          `INSERT INTO payment_records
            (user_id, wallet_transaction_id, gateway, external_tx_id, idempotency_key, amount_bdt, purpose, sender_account, status, verified_at)
           VALUES (?, ?, ?, ?, ?, ?, 'wallet_deposit', ?, 'completed', NOW())`,
          [req.user.id, wtx.insertId, gateway, extId, idemKey, amount_bdt, sender_account || 'SSLCommerz Sandbox']
        );

        await createNotification(
          {
            userId: req.user.id,
            type: 'payment_confirmed',
            title: `Wallet Credited: ৳${amount_bdt}`,
            message: `Your SSLCommerz deposit (${extId}) is confirmed. Available balance: ৳${balAfter}.`,
            link: '/wallet',
          },
          conn
        );
        await logAudit({ actorId: req.user.id, actorRole: req.user.role, action: 'WALLET_DEPOSIT_COMPLETED', entityType: 'payment_record', entityId: payRes.insertId, details: { gateway, amount_bdt }, ip: req.ip }, conn);

        return { id: payRes.insertId, status: 'completed', amount_bdt, gateway, wallet_balance: balAfter };
      }

      // Manual / bKash / Nagad verification flow -> adds to pending_balance_bdt until Admin verifies
      const extId = external_tx_id || `${gateway.toUpperCase()}-${Date.now().toString().slice(-6)}`;
      await conn.query(
        'UPDATE wallets SET pending_balance_bdt = pending_balance_bdt + ? WHERE id = ?',
        [amount_bdt, wallet.id]
      );
      const [payRes] = await conn.query(
        `INSERT INTO payment_records
          (user_id, gateway, external_tx_id, idempotency_key, amount_bdt, purpose, sender_account, status)
         VALUES (?, ?, ?, ?, ?, 'wallet_deposit', ?, 'pending')`,
        [req.user.id, gateway, extId, idemKey, amount_bdt, sender_account || req.user.phone || '']
      );

      await notifyAdmins(
        {
          type: 'payment_pending',
          title: `Verify ${gateway.toUpperCase()} Deposit: ৳${amount_bdt}`,
          message: `${req.user.full_name} submitted Ref ${extId} from ${sender_account || 'N/A'}.`,
          link: '/admin/verifications',
        },
        conn
      );
      await logAudit({ actorId: req.user.id, actorRole: req.user.role, action: 'WALLET_DEPOSIT_PENDING', entityType: 'payment_record', entityId: payRes.insertId, details: { gateway, amount_bdt, extId }, ip: req.ip }, conn);

      return { id: payRes.insertId, status: 'pending', amount_bdt, gateway, external_tx_id: extId };
    });

    res.status(201).json({ success: true, payment: result });
  })
);

// Admin verifies or rejects manual bKash/Nagad/Manual deposit
router.post(
  '/admin/payments/:id/verify',
  authenticate,
  requireRole('admin', 'super_admin'),
  asyncHandler(async (req, res) => {
    const decision = req.body.decision === 'rejected' ? 'rejected' : 'verified';

    const result = await withTransaction(async (conn) => {
      const [[payment]] = await conn.query('SELECT * FROM payment_records WHERE id = ? FOR UPDATE', [req.params.id]);
      if (!payment) throw new AppError('Payment record not found', 404);
      if (payment.status !== 'pending') throw new AppError('Payment has already been processed', 409);

      const [[wallet]] = await conn.query('SELECT * FROM wallets WHERE user_id = ? FOR UPDATE', [payment.user_id]);
      const amt = Number(payment.amount_bdt);

      if (decision === 'rejected') {
        await conn.query(
          "UPDATE payment_records SET status = 'rejected', verified_by = ?, verified_at = NOW() WHERE id = ?",
          [req.user.id, payment.id]
        );
        await conn.query(
          'UPDATE wallets SET pending_balance_bdt = GREATEST(0, pending_balance_bdt - ?) WHERE id = ?',
          [amt, wallet.id]
        );
        await createNotification(
          {
            userId: payment.user_id,
            type: 'payment_rejected',
            title: `Deposit Rejected (৳${amt})`,
            message: `Your ${payment.gateway.toUpperCase()} deposit (${payment.external_tx_id}) could not be verified.`,
            link: '/wallet',
          },
          conn
        );
        return { id: payment.id, status: 'rejected' };
      }

      const balBefore = Number(wallet.available_balance_bdt);
      const balAfter = Number((balBefore + amt).toFixed(2));
      const txRef = `WTX-VER-${Date.now()}-${uuidv4().slice(0, 4).toUpperCase()}`;

      await conn.query(
        `UPDATE wallets
         SET available_balance_bdt = ?,
             pending_balance_bdt = GREATEST(0, pending_balance_bdt - ?),
             total_deposited_bdt = total_deposited_bdt + ?
         WHERE id = ?`,
        [balAfter, amt, amt, wallet.id]
      );

      const [wtx] = await conn.query(
        `INSERT INTO wallet_transactions
          (wallet_id, user_id, reference_code, idempotency_key, tx_type, direction, amount_bdt, balance_before_bdt, balance_after_bdt, status, description)
         VALUES (?, ?, ?, ?, 'deposit', 'credit', ?, ?, ?, 'completed', ?)`,
        [wallet.id, payment.user_id, txRef, `verify-pay-${payment.id}`, amt, balBefore, balAfter, `Verified ${payment.gateway.toUpperCase()} deposit (${payment.external_tx_id})`]
      );

      await conn.query(
        `UPDATE payment_records SET status = 'completed', wallet_transaction_id = ?, verified_by = ?, verified_at = NOW() WHERE id = ?`,
        [wtx.insertId, req.user.id, payment.id]
      );

      await createNotification(
        {
          userId: payment.user_id,
          type: 'payment_confirmed',
          title: `Deposit Verified: ৳${amt} Credited!`,
          message: `Your ${payment.gateway.toUpperCase()} payment (${payment.external_tx_id}) is approved. New balance: ৳${balAfter}.`,
          link: '/wallet',
        },
        conn
      );

      await logAudit({ actorId: req.user.id, actorRole: req.user.role, action: 'PAYMENT_VERIFIED', entityType: 'payment_record', entityId: payment.id, details: { amount_bdt: amt, gateway: payment.gateway }, ip: req.ip }, conn);

      return { id: payment.id, status: 'completed', wallet_balance_after: balAfter };
    });

    res.json({ success: true, payment: result });
  })
);

module.exports = router;
