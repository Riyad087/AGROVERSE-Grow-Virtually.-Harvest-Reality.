const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/config/db');

describe('AgroVerse Full-Stack Backend Integration Tests', () => {
  let customerToken;
  let farmerToken;
  let adminToken;
  let superAdminToken;

  after(async () => {
    await pool.end();
  });

  it('GET /api/health confirms MySQL agroverse connection', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'agroverse');
  });

  it('Authenticates all 4 RBAC roles cleanly', async () => {
    const [cust, farm, adm, sup] = await Promise.all([
      request(app).post('/api/auth/login').send({ email: 'tanvir@agroverse.bd', password: 'Password123!' }),
      request(app).post('/api/auth/login').send({ email: 'karim.farmer@agroverse.bd', password: 'Password123!' }),
      request(app).post('/api/auth/login').send({ email: 'admin@agroverse.bd', password: 'Password123!' }),
      request(app).post('/api/auth/login').send({ email: 'superadmin@agroverse.bd', password: 'Password123!' }),
    ]);
    assert.equal(cust.status, 200);
    assert.equal(farm.status, 200);
    assert.equal(adm.status, 200);
    assert.equal(sup.status, 200);

    customerToken = cust.body.token;
    farmerToken = farm.body.token;
    adminToken = adm.body.token;
    superAdminToken = sup.body.token;
  });

  it('Enforces strict RBAC boundaries across roles', async () => {
    const custAdmin = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(custAdmin.status, 403);

    const adminSettingsPut = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ settings: [{ setting_key: 'platform_commission_percent', setting_value: '5' }] });
    assert.equal(adminSettingsPut.status, 403);

    const superSettingsPut = await request(app)
      .put('/api/admin/settings')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ settings: [{ setting_key: 'platform_commission_percent', setting_value: '5' }] });
    assert.equal(superSettingsPut.status, 200);
  });

  it('Lists 4 Bangladesh farms, 12 crops with 9 stages each, and active marketplace listings', async () => {
    const [farmsRes, cropsRes, mktRes] = await Promise.all([
      request(app).get('/api/farms'),
      request(app).get('/api/crops'),
      request(app).get('/api/marketplace'),
    ]);
    assert.equal(farmsRes.status, 200);
    assert.ok(farmsRes.body.farms.length >= 4);

    assert.equal(cropsRes.status, 200);
    assert.ok(cropsRes.body.crops.length >= 12);
    assert.equal(cropsRes.body.crops[0].stages.length, 9);

    assert.equal(mktRes.status, 200);
    assert.ok(mktRes.body.listings.length >= 5);
  });

  it('Prevents double booking an already occupied plot', async () => {
    const plotsRes = await request(app).get('/api/plots');
    const occupied = plotsRes.body.plots.find((p) => p.availability_status !== 'available');
    assert.ok(occupied);

    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        plot_id: occupied.id,
        start_date: '2026-12-01',
        duration_days: 90,
        contract_accepted: true,
      });
    assert.equal(bookRes.status, 409);
  });

  it('Prevents marketplace overselling beyond verified inventory', async () => {
    const mktRes = await request(app).get('/api/marketplace');
    const first = mktRes.body.listings[0];
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ listing_id: first.id, quantity_kg: Number(first.available_quantity_kg) + 500 }],
        fulfillment_type: 'delivery',
        delivery_address: 'Dhaka',
        payment_method: 'wallet',
      });
    assert.equal(orderRes.status, 409);
  });

  it('Returns synchronized Virtual Farm profile, achievements, and leaderboard', async () => {
    const res = await request(app)
      .get('/api/game/profile')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(res.status, 200);
    assert.ok(res.body.virtualPlots.length >= 1);
    assert.ok(res.body.achievements.length >= 6);
    assert.ok(res.body.leaderboard.length >= 2);
  });

  it('Returns Farmer mobile dashboard scoped to assigned tasks only', async () => {
    const res = await request(app)
      .get('/api/farmer/dashboard')
      .set('Authorization', `Bearer ${farmerToken}`);
    assert.equal(res.status, 200);
    assert.ok(res.body.farms.length >= 1);
    assert.ok(res.body.tasks.length >= 1);
  });

  it('Returns Admin analytics dashboard and verification queue', async () => {
    const [dash, verif] = await Promise.all([
      request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/admin/verification-requests').set('Authorization', `Bearer ${adminToken}`),
    ]);
    assert.equal(dash.status, 200);
    assert.ok(dash.body.overview.total_farms >= 4);
    assert.equal(verif.status, 200);
    assert.ok(Array.isArray(verif.body.pendingTasks));
    assert.ok(Array.isArray(verif.body.pendingPayments));
  });

  it('Provides AI Crop Disease Assistant guidance', async () => {
    const res = await request(app)
      .post('/api/assistant/diagnose')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ symptoms: 'yellow curling leaves with whiteflies on tomato' });
    assert.equal(res.status, 200);
    assert.ok(res.body.advisory.primary_diagnosis.includes('Viral'));
  });
});
