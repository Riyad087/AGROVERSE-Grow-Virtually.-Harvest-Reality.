const path = require('path');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const DEFAULT_STAGES = [
  { order: 1, name: 'Land Preparation', code: 'land_preparation', start: 0, end: 5, visual: 'soil_prep', desc: 'Ploughing, bed raising, and organic compost enrichment.', tips: 'Ensure drainage channels are clear before seeding.' },
  { order: 2, name: 'Seed Planting', code: 'planting', start: 6, end: 10, visual: 'seeded', desc: 'Sowing certified seeds or transplanting nursery seedlings.', tips: 'Maintain optimal row spacing and light mulching.' },
  { order: 3, name: 'Germination', code: 'germination', start: 11, end: 18, visual: 'sprout', desc: 'Initial sprouting and root establishment.', tips: 'Keep topsoil consistently moist without waterlogging.' },
  { order: 4, name: 'Seedling', code: 'seedling', start: 19, end: 28, visual: 'seedling', desc: 'Young shoots developing true leaves.', tips: 'Apply light organic starter nutrition and inspect for pests.' },
  { order: 5, name: 'Vegetative Growth', code: 'growing', start: 29, end: 44, visual: 'vegetative', desc: 'Rapid stem, canopy, and root development.', tips: 'Balanced NPK nutrition and weed removal.' },
  { order: 6, name: 'Flowering', code: 'flowering', start: 45, end: 56, visual: 'flowering', desc: 'Blossom emergence and pollination phase.', tips: 'Avoid overhead watering during peak bloom.' },
  { order: 7, name: 'Fruiting', code: 'fruiting', start: 57, end: 72, visual: 'fruiting', desc: 'Fruit setting, sizing, and nutrient accumulation.', tips: 'Support heavy branches and monitor potassium levels.' },
  { order: 8, name: 'Harvest Ready', code: 'harvest_ready', start: 73, end: 82, visual: 'harvest_ready', desc: 'Crops reach peak maturity, color, and brix level.', tips: 'Harvest during cool morning hours for maximum shelf life.' },
  { order: 9, name: 'Harvest Completed', code: 'completed', start: 83, end: 90, visual: 'harvested', desc: 'Full yield weighed, graded, and logged into inventory.', tips: 'Prepare plot for cover cropping or next seasonal rotation.' },
];

const CROPS = [
  {
    name: 'Tomato', slug: 'tomato', category: 'Fruit Vegetable',
    image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80',
    desc: 'High-yield BARI hybrid tomatoes grown on raised drip-irrigated beds with bamboo trellising.',
    seasons: 'Rabi (Oct–Mar), Early Kharif', soil: 'Well-drained sandy loam, pH 6.0–6.8',
    area: 100, seeds: '35g certified hybrid seedlings per 100 sqft', days: 85, harvestDays: 20,
    water: 'Drip irrigation 2x daily during fruiting', fertilizer: 'Vermicompost + balanced NPK + Calcium foliar spray',
    yMin: 38, yMax: 55, cost: 2800, mkt: 75, buyback: 58,
    instructions: 'Raise beds 15cm high, transplant 25-day seedlings at 45cm spacing, stake at week 4.',
    diseases: ['Early Blight', 'Tomato Leaf Curl Virus', 'Blossom End Rot'],
    varieties: [
      { name: 'BARI Tomato-14', days: 85, mult: 1.1, season: 'Winter peak yield' },
      { name: 'Mintoo Super Hybrid', days: 78, mult: 1.2, season: 'All-season heat tolerant' },
    ],
  },
  {
    name: 'Potato', slug: 'potato', category: 'Root & Tuber',
    image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80',
    desc: 'Premium Bogura Diamant & Cardinal potatoes cultivated in loose alluvial loam.',
    seasons: 'Rabi (Nov–Feb)', soil: 'Friable alluvial sandy loam, pH 5.5–6.5',
    area: 250, seeds: '12kg BADC Grade-A seed tubers per 250 sqft', days: 90, harvestDays: 10,
    water: 'Furrow irrigation every 10–12 days', fertilizer: 'Cow dung compost + Urea + TSP + MoP + Gypsum',
    yMin: 85, yMax: 120, cost: 3900, mkt: 45, buyback: 36,
    instructions: 'Plant whole sprouted tubers 10cm deep, earth-up ridges at 30 and 45 days.',
    diseases: ['Late Blight', 'Bacterial Wilt', 'Tuber Moth'],
    varieties: [
      { name: 'Diamant (BARI Alu-7)', days: 90, mult: 1.15, season: 'Rabi standard' },
      { name: 'Cardinal Red', days: 88, mult: 1.05, season: 'Export skin quality' },
    ],
  },
  {
    name: 'Cucumber', slug: 'cucumber', category: 'Vine Vegetable',
    image: 'https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?auto=format&fit=crop&w=800&q=80',
    desc: 'Crisp, pesticide-safe trellis cucumbers with rapid 55-day harvest turnaround.',
    seasons: 'Kharif-1, Kharif-2, Late Rabi', soil: 'Rich loamy soil with high organic matter',
    area: 100, seeds: '15g hybrid seed pack per 100 sqft', days: 58, harvestDays: 18,
    water: 'Frequent shallow watering every 2 days', fertilizer: 'Compost + Urea top-dress + Boron micronutrient',
    yMin: 40, yMax: 60, cost: 2200, mkt: 60, buyback: 46,
    instructions: 'Sow 2 seeds per pit along bamboo net trellis; prune lower suckers for airflow.',
    diseases: ['Downy Mildew', 'Fruit Fly', 'Powdery Mildew'],
    varieties: [
      { name: 'Shila Green Hybrid', days: 55, mult: 1.15, season: 'Fast summer crop' },
      { name: 'BARI Shosha-1', days: 60, mult: 1.0, season: 'Disease resilient' },
    ],
  },
  {
    name: 'Eggplant', slug: 'eggplant', category: 'Fruit Vegetable',
    image: 'https://images.unsplash.com/photo-1615484477778-ca3b77940c25?auto=format&fit=crop&w=800&q=80',
    desc: 'Glossy purple Islampuri & BARI Begun grown with pheromone-trap IPM protection.',
    seasons: 'Year-round (Peak Rabi & Summer)', soil: 'Deep fertile clay loam, pH 6.0–7.0',
    area: 100, seeds: '30 nursery seedlings per 100 sqft', days: 95, harvestDays: 30,
    water: 'Moderate weekly drip irrigation', fertilizer: 'Organic compost + NPK split doses',
    yMin: 45, yMax: 68, cost: 2900, mkt: 65, buyback: 50,
    instructions: 'Install pheromone traps at flowering to control shoot and fruit borer naturally.',
    diseases: ['Shoot & Fruit Borer', 'Bacterial Wilt', 'Little Leaf'],
    varieties: [
      { name: 'BARI Begun-8', days: 95, mult: 1.1, season: 'Long fruiting window' },
      { name: 'Islampuri Purple', days: 90, mult: 1.0, season: 'Premium local favorite' },
    ],
  },
  {
    name: 'Chili', slug: 'chili', category: 'Spice Crop',
    image: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=800&q=80',
    desc: 'Pungent green & red Bogura hybrid chilies with multiple pickings per cycle.',
    seasons: 'Rabi & Kharif', soil: 'Well-drained loam with zero standing water',
    area: 100, seeds: '40 seedlings per 100 sqft', days: 90, harvestDays: 35,
    water: 'Light controlled irrigation; avoid excess moisture', fertilizer: 'Compost + Potash-rich fertilizer + Zinc',
    yMin: 18, yMax: 28, cost: 2600, mkt: 150, buyback: 120,
    instructions: 'Transplant healthy 30-day seedlings, mulch beds with straw to prevent thrips.',
    diseases: ['Anthracnose', 'Thrips & Mites', 'Leaf Curl'],
    varieties: [
      { name: 'Bogura Jhalkathi', days: 90, mult: 1.05, season: 'High pungency' },
      { name: 'BARI Morich-2', days: 85, mult: 1.15, season: 'Year-round pickings' },
    ],
  },
  {
    name: 'Spinach', slug: 'spinach', category: 'Leafy Green',
    image: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=80',
    desc: 'Nutrient-dense organic Palong Shak harvested tender in just 42 days.',
    seasons: 'Rabi (Oct–Feb)', soil: 'Nitrogen-rich fine loam',
    area: 100, seeds: '60g soaked seeds per 100 sqft', days: 42, harvestDays: 10,
    water: 'Gentle sprinkler misting every 2 days', fertilizer: 'Vermicompost + light nitrogen top dressing',
    yMin: 24, yMax: 36, cost: 1400, mkt: 55, buyback: 42,
    instructions: 'Soak seeds 12 hours before broadcasting; thin crowded patches at day 14.',
    diseases: ['Leaf Spot', 'Aphids', 'Downy Mildew'],
    varieties: [
      { name: 'Kopi Palong', days: 42, mult: 1.1, season: 'Broad tender leaves' },
      { name: 'BARI Palong-1', days: 45, mult: 1.05, season: 'High iron density' },
    ],
  },
  {
    name: 'Cauliflower', slug: 'cauliflower', category: 'Brassica',
    image: 'https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?auto=format&fit=crop&w=800&q=80',
    desc: 'Snow-white compact curds grown with boron-balanced winter agronomy.',
    seasons: 'Rabi (Sep–Feb)', soil: 'Fertile clay loam, pH 6.0–6.8',
    area: 250, seeds: '75 seedlings per 250 sqft', days: 80, harvestDays: 12,
    water: 'Consistent moisture during curd initiation', fertilizer: 'Compost + NPK + Boron + Molybdenum',
    yMin: 55, yMax: 78, cost: 3100, mkt: 65, buyback: 52,
    instructions: 'Blanch curds by tying outer leaves 7 days before harvest for bright white heads.',
    diseases: ['Black Rot', 'Diamondback Moth', 'Curd Browning'],
    varieties: [
      { name: 'Snow Crown Hybrid', days: 75, mult: 1.15, season: 'Early winter' },
      { name: 'BARI Fulkopi-1', days: 85, mult: 1.0, season: 'Dense heavy curds' },
    ],
  },
  {
    name: 'Cabbage', slug: 'cabbage', category: 'Brassica',
    image: 'https://images.unsplash.com/photo-1594282486552-05b4d80fbb9f?auto=format&fit=crop&w=800&q=80',
    desc: 'Crunchy, tight-headed Atlas-70 winter cabbages ideal for fresh market & buyback.',
    seasons: 'Rabi (Oct–Feb)', soil: 'Moisture-retentive rich loam',
    area: 250, seeds: '80 seedlings per 250 sqft', days: 85, harvestDays: 14,
    water: 'Even watering weekly to prevent head splitting', fertilizer: 'Organic manure + NPK split dosing',
    yMin: 80, yMax: 115, cost: 3000, mkt: 42, buyback: 34,
    instructions: 'Transplant at 45x45cm; inspect underside of leaves weekly for caterpillars.',
    diseases: ['Clubroot', 'Black Rot', 'Cabbage Looper'],
    varieties: [
      { name: 'Atlas-70', days: 82, mult: 1.2, season: 'Commercial heavy head' },
      { name: 'Green Express', days: 75, mult: 1.05, season: 'Fast early winter' },
    ],
  },
  {
    name: 'Carrot', slug: 'carrot', category: 'Root & Tuber',
    image: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=800&q=80',
    desc: 'Sweet, vibrant orange Kuroda carrots grown in deep stone-free raised sandy beds.',
    seasons: 'Rabi (Oct–Feb)', soil: 'Deep loose sandy loam, zero clods',
    area: 100, seeds: '25g pelleted seed per 100 sqft', days: 80, harvestDays: 12,
    water: 'Fine uniform irrigation during germination', fertilizer: 'Well-rotted compost + Potash (avoid fresh manure)',
    yMin: 32, yMax: 48, cost: 2300, mkt: 70, buyback: 55,
    instructions: 'Till soil 30cm deep; thin seedlings to 5cm spacing at day 20 for straight roots.',
    diseases: ['Alternaria Leaf Blight', 'Root Knot Nematode', 'Root Splitting'],
    varieties: [
      { name: 'New Kuroda', days: 80, mult: 1.15, season: 'Sweet crisp core' },
      { name: 'Nantes Scarlet', days: 75, mult: 1.0, season: 'Cylindrical uniform root' },
    ],
  },
  {
    name: 'Radish', slug: 'radish', category: 'Root & Tuber',
    image: 'https://images.unsplash.com/photo-1589927986089-35812388d1f4?auto=format&fit=crop&w=800&q=80',
    desc: 'Fast-growing Tasaki Mula white radishes harvested crisp in 48 days.',
    seasons: 'Rabi & Late Monsoon', soil: 'Light well-aerated sandy loam',
    area: 100, seeds: '40g seed per 100 sqft', days: 48, harvestDays: 8,
    water: 'Consistent moisture every 3 days to avoid pithiness', fertilizer: 'Compost + balanced NPK',
    yMin: 45, yMax: 65, cost: 1600, mkt: 38, buyback: 28,
    instructions: 'Direct sow on 20cm ridges; harvest promptly at peak crispness.',
    diseases: ['White Rust', 'Flea Beetle', 'Soft Rot'],
    varieties: [
      { name: 'Tasaki San', days: 48, mult: 1.15, season: 'Long tender white root' },
      { name: 'BARI Mula-1', days: 52, mult: 1.05, season: 'High tonnage' },
    ],
  },
  {
    name: 'Pumpkin', slug: 'pumpkin', category: 'Vine Vegetable',
    image: 'https://images.unsplash.com/photo-1570586437263-ab629fccc818?auto=format&fit=crop&w=800&q=80',
    desc: 'Sweet Mishti Kumra pumpkins with long post-harvest shelf life and strong buyback value.',
    seasons: 'Year-round (Best Rabi & Early Kharif)', soil: 'Deep fertile loam with sunny exposure',
    area: 500, seeds: '30g seed per 500 sqft', days: 105, harvestDays: 20,
    water: 'Deep pit watering twice weekly', fertilizer: 'Pit compost + TSP + Potash',
    yMin: 120, yMax: 175, cost: 3400, mkt: 45, buyback: 35,
    instructions: 'Hand-pollinate early morning flowers if bee activity is low; place straw pads under fruits.',
    diseases: ['Pumpkin Fruit Fly', 'Mosaic Virus', 'Powdery Mildew'],
    varieties: [
      { name: 'BARI Mistikumra-2', days: 105, mult: 1.15, season: 'Deep orange flesh' },
      { name: 'Sweety Hybrid', days: 95, mult: 1.1, season: 'Compact high-sugar fruit' },
    ],
  },
  {
    name: 'Rice', slug: 'rice', category: 'Grain & Cereal',
    image: 'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=800&q=80',
    desc: 'Aromatic Chinigura & BRRI Dhan-28 paddy cultivated with alternate wetting & drying (AWD).',
    seasons: 'Boro (Nov–May) & Aman (Jul–Nov)', soil: 'Fertile silt clay loam',
    area: 1000, seeds: '1.5kg certified seedbed seedlings per 1000 sqft', days: 120, harvestDays: 10,
    water: 'AWD controlled paddy irrigation', fertilizer: 'USG Urea + TSP + MoP + Zinc Sulfate',
    yMin: 55, yMax: 78, cost: 4800, mkt: 95, buyback: 78,
    instructions: 'Transplant 25-day seedlings in 20x15cm lines; drain water 15 days before harvesting.',
    diseases: ['Rice Blast', 'Brown Planthopper', 'Sheath Blight'],
    varieties: [
      { name: 'BRRI Dhan-28', days: 120, mult: 1.15, season: 'Boro staple premium' },
      { name: 'Aromatic Chinigura', days: 130, mult: 0.9, season: 'High-value fragrant rice' },
    ],
  },
];

async function seed() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'agroverse',
    multipleStatements: true,
  });

  try {
    await connection.beginTransaction();

    // Check if already seeded
    const [existingRoles] = await connection.query('SELECT COUNT(*) AS cnt FROM roles');
    if (existingRoles[0].cnt > 0) {
      console.log('Database already contains seeded data. Use migrate --fresh before re-seeding.');
      await connection.rollback();
      return;
    }

    // 1. Roles & Permissions
    const rolesData = [
      ['customer', 'Customer', 'Rents plots, cultivates crops virtually & physically, trades harvests'],
      ['farmer', 'Field Farmer', 'Executes physical farming tasks and submits verified field evidence'],
      ['admin', 'Farm Administrator', 'Manages farms, plots, cycles, verifications, marketplace, and reports'],
      ['super_admin', 'Super Administrator', 'Full platform control, gateways, commissions, settings, and audit logs'],
    ];
    const roleIds = {};
    for (const [name, display, desc] of rolesData) {
      const [res] = await connection.query(
        'INSERT INTO roles (name, display_name, description) VALUES (?, ?, ?)',
        [name, display, desc]
      );
      roleIds[name] = res.insertId;
    }

    const permsData = [
      ['farms.read', 'farms', 'View farms and plots'],
      ['farms.manage', 'farms', 'Create and edit farms and plots'],
      ['cycles.create', 'farming', 'Start farming cycles'],
      ['cycles.manage', 'farming', 'Approve cycles and assign farmers'],
      ['tasks.execute', 'operations', 'Update assigned tasks and upload evidence'],
      ['tasks.verify', 'operations', 'Review and verify farmer evidence'],
      ['harvests.submit', 'harvest', 'Record harvest yields'],
      ['harvests.verify', 'harvest', 'Approve harvest records'],
      ['marketplace.trade', 'marketplace', 'Buy and sell verified harvests'],
      ['wallet.use', 'finance', 'Manage personal wallet and deposits'],
      ['finance.manage', 'finance', 'Verify payments and view revenue reports'],
      ['system.configure', 'system', 'Manage admins, gateways, commissions, audit logs'],
    ];
    const permIds = {};
    for (const [code, mod, desc] of permsData) {
      const [res] = await connection.query(
        'INSERT INTO permissions (code, module, description) VALUES (?, ?, ?)',
        [code, mod, desc]
      );
      permIds[code] = res.insertId;
    }

    const rolePermMap = {
      customer: ['farms.read', 'cycles.create', 'marketplace.trade', 'wallet.use'],
      farmer: ['farms.read', 'tasks.execute', 'harvests.submit'],
      admin: ['farms.read', 'farms.manage', 'cycles.manage', 'tasks.verify', 'harvests.verify', 'marketplace.trade', 'finance.manage'],
      super_admin: Object.keys(permIds),
    };
    for (const [rName, codes] of Object.entries(rolePermMap)) {
      for (const code of codes) {
        await connection.query(
          'INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)',
          [roleIds[rName], permIds[code]]
        );
      }
    }

    // 2. Users
    const passwordHash = await bcrypt.hash('Password123!', 10);
    const usersData = [
      ['super_admin', 'Rafiqul Islam', 'superadmin@agroverse.bd', '+8801711000001', 'Gulshan-2, Dhaka', 'Dhaka', 1],
      ['admin', 'Farhana Akter', 'admin@agroverse.bd', '+8801711000002', 'Banani, Dhaka', 'Dhaka', 1],
      ['farmer', 'Abdul Karim', 'karim.farmer@agroverse.bd', '+8801811000003', 'Savar Agri Hub, Dhaka', 'Dhaka', 0],
      ['farmer', 'Abdur Rahim', 'rahim.farmer@agroverse.bd', '+8801811000004', 'Sherpur Road, Bogura', 'Rajshahi', 0],
      ['customer', 'Tanvir Hasan', 'tanvir@agroverse.bd', '+8801911000005', 'Dhanmondi 27, Dhaka', 'Dhaka', 1],
      ['customer', 'Nusrat Jahan', 'nusrat@agroverse.bd', '+8801911000006', 'Uttara Sector 7, Dhaka', 'Dhaka', 1],
    ];
    const userIds = {};
    for (const [role, fullName, email, phone, address, division, verifiedSeller] of usersData) {
      const [res] = await connection.query(
        `INSERT INTO users (role_id, full_name, email, phone, password_hash, address, division, is_verified_seller)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [roleIds[role], fullName, email, phone, passwordHash, address, division, verifiedSeller]
      );
      userIds[email] = res.insertId;

      // Wallet for every user
      let avail = 0;
      let pending = 0;
      let deposited = 0;
      if (email === 'tanvir@agroverse.bd') { avail = 25000; pending = 5000; deposited = 32000; }
      if (email === 'nusrat@agroverse.bd') { avail = 18500; pending = 0; deposited = 20000; }
      await connection.query(
        `INSERT INTO wallets (user_id, available_balance_bdt, pending_balance_bdt, total_deposited_bdt)
         VALUES (?, ?, ?, ?)`,
        [res.insertId, avail, pending, deposited]
      );

      // Game profile for customers
      if (role === 'customer') {
        const xp = email === 'tanvir@agroverse.bd' ? 680 : 1240;
        const level = email === 'tanvir@agroverse.bd' ? 2 : 3;
        const title = email === 'tanvir@agroverse.bd' ? 'Skilled Farmer' : 'Professional Farmer';
        await connection.query(
          `INSERT INTO game_profiles
            (user_id, xp, level, level_title, streak_days, last_activity_date, total_cycles_started, total_cycles_completed, total_harvested_kg, progress_score, seasonal_points)
           VALUES (?, ?, ?, ?, ?, CURDATE(), ?, ?, ?, ?, ?)`,
          [res.insertId, xp, level, title, email === 'tanvir@agroverse.bd' ? 6 : 14, email === 'tanvir@agroverse.bd' ? 3 : 4, email === 'tanvir@agroverse.bd' ? 1 : 2, email === 'tanvir@agroverse.bd' ? 32.5 : 86.0, email === 'tanvir@agroverse.bd' ? 78 : 92, email === 'tanvir@agroverse.bd' ? 420 : 810]
        );
      }
    }

    const superAdminId = userIds['superadmin@agroverse.bd'];
    const adminId = userIds['admin@agroverse.bd'];
    const farmerKarimId = userIds['karim.farmer@agroverse.bd'];
    const farmerRahimId = userIds['rahim.farmer@agroverse.bd'];
    const customerTanvirId = userIds['tanvir@agroverse.bd'];
    const customerNusratId = userIds['nusrat@agroverse.bd'];

    // 3. Farms & Farmer Assignments
    const farmsData = [
      {
        name: 'Savar Green Valley Farm', slug: 'savar-green-valley', location: 'Savar, Dhaka', division: 'Dhaka',
        address: 'Plot 14, Birulia Agri Road, Savar, Dhaka 1340', lat: 23.8583, lng: 90.2667,
        totalArea: 15000, availArea: 11250, soil: 'Fertile Alluvial Sandy Loam (pH 6.4)',
        irrigation: 'Automated solar drip irrigation + deep tube well',
        resources: ['Solar Drip Network', 'Organic Compost Unit', 'Nursery Polyhouse', 'Cold Sorting Shed'],
        images: ['https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=80'],
        desc: 'Flagship peri-urban AgroVerse farm 45 minutes from Dhaka offering weekend farm visits and live crop monitoring.',
        farmer: farmerKarimId,
      },
      {
        name: 'Bogura Golden Soil Agro Estate', slug: 'bogura-golden-soil', location: 'Sherpur, Bogura', division: 'Rajshahi',
        address: 'Karotoa Agro Zone, Sherpur, Bogura 5840', lat: 24.8465, lng: 89.3773,
        totalArea: 24000, availArea: 18500, soil: 'Deep Silt Loam (pH 6.1) — Premier Potato & Chili Belt',
        irrigation: 'Canal-fed furrow & micro-sprinkler system',
        resources: ['BADC Certified Seed Bank', 'Tractor & Ridger Fleet', 'Pheromone IPM Station', 'Packhouse'],
        images: ['https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1000&q=80'],
        desc: 'Located in northern Bangladesh’s renowned vegetable belt, specializing in potatoes, chilies, and winter brassicas.',
        farmer: farmerRahimId,
      },
      {
        name: 'Gazipur Eco Terrace Farm', slug: 'gazipur-eco-terrace', location: 'Kapasia, Gazipur', division: 'Dhaka',
        address: 'Shitalakshya Green Corridor, Kapasia, Gazipur 1730', lat: 24.0023, lng: 90.4264,
        totalArea: 12000, availArea: 9500, soil: 'Elevated Red-Brown Loam enriched with Vermicompost',
        irrigation: 'Rainwater reservoir + gravity drip lines',
        resources: ['Vermicompost Facility', 'Bamboo Trellis Blocks', 'Organic Bio-Pesticide Lab'],
        images: ['https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1000&q=80'],
        desc: 'Flood-free Madhupur tract upland farm designed for safe leafy greens, cucumbers, and year-round tomatoes.',
        farmer: farmerKarimId,
      },
      {
        name: 'Jashore Fresh Harvest Park', slug: 'jashore-fresh-harvest', location: 'Chougachha, Jashore', division: 'Khulna',
        address: 'Kopotakkho Agro Park, Chougachha, Jashore 7410', lat: 23.1664, lng: 89.2081,
        totalArea: 20000, availArea: 16500, soil: 'Rich Gangetic Floodplain Loam',
        irrigation: 'Deep borewell & AWD paddy channels',
        resources: ['Dedicated Cooling Van', 'Soil Moisture Sensors', 'Rice Drying Yard'],
        images: ['https://images.unsplash.com/photo-1523741543316-beb7fc7023d8?auto=format&fit=crop&w=1000&q=80'],
        desc: 'High-efficiency southern farm cluster supporting both vegetable plots and aromatic rice cultivation.',
        farmer: farmerRahimId,
      },
    ];

    const farmIds = {};
    for (const f of farmsData) {
      const [res] = await connection.query(
        `INSERT INTO farms (name, slug, location, division, address, latitude, longitude, total_area_sqft, available_area_sqft, soil_info, irrigation_facilities, resources_json, images_json, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [f.name, f.slug, f.location, f.division, f.address, f.lat, f.lng, f.totalArea, f.availArea, f.soil, f.irrigation, JSON.stringify(f.resources), JSON.stringify(f.images), f.desc]
      );
      farmIds[f.slug] = res.insertId;
      await connection.query('INSERT INTO farm_farmers (farm_id, farmer_id) VALUES (?, ?)', [res.insertId, f.farmer]);
    }

    // 4. Farm Plots (configurable 100, 250, 500, 1000 sqft; dedicated & shared)
    const plotsData = [
      // Savar
      { farm: 'savar-green-valley', code: 'SAV-A1', name: 'Savar Plot A1 (North Drip)', size: 100, dim: '10ft × 10ft', soil: 'Sandy Loam', model: 'dedicated', rent: 1800, fee: 450, status: 'occupied', cust: customerTanvirId },
      { farm: 'savar-green-valley', code: 'SAV-A2', name: 'Savar Plot A2 (Leafy Zone)', size: 100, dim: '10ft × 10ft', soil: 'Fine Organic Loam', model: 'dedicated', rent: 1700, fee: 400, status: 'occupied', cust: customerTanvirId },
      { farm: 'savar-green-valley', code: 'SAV-B1', name: 'Savar Plot B1 (Family Block)', size: 250, dim: '25ft × 10ft', soil: 'Sandy Loam', model: 'dedicated', rent: 3800, fee: 850, status: 'available', cust: null },
      { farm: 'savar-green-valley', code: 'SAV-C1', name: 'Savar Plot C1 (Shared Harvest)', size: 500, dim: '25ft × 20ft', soil: 'Alluvial Loam', model: 'shared', rent: 5800, fee: 1200, status: 'available', cust: null },
      // Bogura
      { farm: 'bogura-golden-soil', code: 'BOG-A1', name: 'Bogura Plot A1 (Tuber Ridge)', size: 250, dim: '25ft × 10ft', soil: 'Silt Loam', model: 'dedicated', rent: 3200, fee: 750, status: 'occupied', cust: customerTanvirId },
      { farm: 'bogura-golden-soil', code: 'BOG-B1', name: 'Bogura Plot B1 (Spice Row)', size: 100, dim: '10ft × 10ft', soil: 'Well-Drained Loam', model: 'dedicated', rent: 1600, fee: 400, status: 'occupied', cust: customerNusratId },
      { farm: 'bogura-golden-soil', code: 'BOG-C1', name: 'Bogura Plot C1 (Commercial Half)', size: 500, dim: '25ft × 20ft', soil: 'Silt Loam', model: 'dedicated', rent: 6000, fee: 1250, status: 'available', cust: null },
      { farm: 'bogura-golden-soil', code: 'BOG-D1', name: 'Bogura Plot D1 (Estate Block)', size: 1000, dim: '50ft × 20ft', soil: 'Deep Alluvial Loam', model: 'shared', rent: 9500, fee: 1800, status: 'available', cust: null },
      // Gazipur
      { farm: 'gazipur-eco-terrace', code: 'GAZ-A1', name: 'Gazipur Terrace A1 (Trellis)', size: 100, dim: '10ft × 10ft', soil: 'Red-Brown Compost Loam', model: 'dedicated', rent: 1750, fee: 450, status: 'available', cust: null },
      { farm: 'gazipur-eco-terrace', code: 'GAZ-B1', name: 'Gazipur Terrace B1 (Organic Bed)', size: 250, dim: '25ft × 10ft', soil: 'Vermicompost Loam', model: 'dedicated', rent: 3600, fee: 800, status: 'available', cust: null },
      { farm: 'gazipur-eco-terrace', code: 'GAZ-C1', name: 'Gazipur Terrace C1 (Vine Block)', size: 500, dim: '25ft × 20ft', soil: 'Upland Loam', model: 'shared', rent: 5400, fee: 1100, status: 'available', cust: null },
      // Jashore
      { farm: 'jashore-fresh-harvest', code: 'JAS-A1', name: 'Jashore Plot A1 (Fresh Bed)', size: 250, dim: '25ft × 10ft', soil: 'Gangetic Loam', model: 'dedicated', rent: 3100, fee: 700, status: 'available', cust: null },
      { farm: 'jashore-fresh-harvest', code: 'JAS-B1', name: 'Jashore Plot B1 (Pumpkin Patch)', size: 500, dim: '25ft × 20ft', soil: 'Deep Loam', model: 'dedicated', rent: 5600, fee: 1150, status: 'available', cust: null },
      { farm: 'jashore-fresh-harvest', code: 'JAS-R1', name: 'Jashore Paddy Block R1', size: 1000, dim: '50ft × 20ft', soil: 'Silt Clay Loam', model: 'dedicated', rent: 8800, fee: 1600, status: 'available', cust: null },
    ];

    const plotIds = {};
    for (const p of plotsData) {
      const terms = p.model === 'dedicated'
        ? 'Dedicated Plot Lease: Customer holds exclusive crop ownership of all verified produce harvested from this demarcated plot for the cycle duration. Yields depend on natural weather and agricultural conditions and are not guaranteed.'
        : 'Shared Crop Allocation: Customer holds a documented proportional share of verified produce from this managed farm block. Risks of weather or pest events are transparently disclosed.';
      const [res] = await connection.query(
        `INSERT INTO farm_plots (farm_id, plot_code, name, size_sqft, dimensions, soil_type, allocation_model, rent_price_bdt, service_fee_bdt, availability_status, current_customer_id, images_json, contractual_terms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [farmIds[p.farm], p.code, p.name, p.size, p.dim, p.soil, p.model, p.rent, p.fee, p.status, p.cust, JSON.stringify(['https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=800&q=80']), terms]
      );
      plotIds[p.code] = res.insertId;
    }

    // 5. Crops, Varieties, and Stages
    const cropIds = {};
    const varietyIds = {};
    for (const c of CROPS) {
      const [res] = await connection.query(
        `INSERT INTO crops (name, slug, category, image_url, description, suitable_seasons, soil_requirements, required_area_sqft, seed_requirements, estimated_growing_days, estimated_harvest_days, water_requirements, fertilizer_requirements, expected_yield_min_kg, expected_yield_max_kg, estimated_cultivation_cost_bdt, estimated_market_price_bdt, buyback_price_bdt, buyback_max_kg, buyback_quality_notes, farming_instructions, disease_info_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [c.name, c.slug, c.category, c.image, c.desc, c.seasons, c.soil, c.area, c.seeds, c.days, c.harvestDays, c.water, c.fertilizer, c.yMin, c.yMax, c.cost, c.mkt, c.buyback, 500, 'Grade A+/A fresh produce free of rot; Grade B accepted at 85% buyback rate.', c.instructions, JSON.stringify(c.diseases)]
      );
      cropIds[c.slug] = res.insertId;

      for (let i = 0; i < c.varieties.length; i++) {
        const v = c.varieties[i];
        const [vRes] = await connection.query(
          'INSERT INTO crop_varieties (crop_id, name, growing_days, yield_multiplier, season_notes, description) VALUES (?, ?, ?, ?, ?, ?)',
          [res.insertId, v.name, v.days, v.mult, v.season, `${v.name} — ${v.season}`]
        );
        if (i === 0) varietyIds[c.slug] = vRes.insertId;
      }

      const scale = c.days / 90;
      for (const s of DEFAULT_STAGES) {
        await connection.query(
          `INSERT INTO crop_stages (crop_id, stage_order, name, code, day_start, day_end, description, visual_key, care_tips)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [res.insertId, s.order, s.name, s.code, Math.round(s.start * scale), Math.round(s.end * scale), s.desc, s.visual, s.tips]
        );
      }
    }

    // 6. Plot Bookings & Farming Cycles
    const [bk1] = await connection.query(
      `INSERT INTO plot_bookings (booking_code, plot_id, customer_id, allocation_model, start_date, end_date, rent_amount_bdt, service_fee_bdt, total_amount_bdt, payment_status, status, contract_accepted, terms_snapshot_json)
       VALUES ('BK-2026-1001', ?, ?, 'dedicated', DATE_SUB(CURDATE(), INTERVAL 62 DAY), DATE_ADD(CURDATE(), INTERVAL 30 DAY), 1800, 450, 2250, 'paid', 'active', 1, ?)`,
      [plotIds['SAV-A1'], customerTanvirId, JSON.stringify({ model: 'dedicated', riskDisclosed: true })]
    );
    const [bk2] = await connection.query(
      `INSERT INTO plot_bookings (booking_code, plot_id, customer_id, allocation_model, start_date, end_date, rent_amount_bdt, service_fee_bdt, total_amount_bdt, payment_status, status, contract_accepted, terms_snapshot_json)
       VALUES ('BK-2026-1002', ?, ?, 'dedicated', DATE_SUB(CURDATE(), INTERVAL 45 DAY), DATE_ADD(CURDATE(), INTERVAL 15 DAY), 1700, 400, 2100, 'paid', 'active', 1, ?)`,
      [plotIds['SAV-A2'], customerTanvirId, JSON.stringify({ model: 'dedicated', riskDisclosed: true })]
    );
    const [bk3] = await connection.query(
      `INSERT INTO plot_bookings (booking_code, plot_id, customer_id, allocation_model, start_date, end_date, rent_amount_bdt, service_fee_bdt, total_amount_bdt, payment_status, status, contract_accepted, terms_snapshot_json)
       VALUES ('BK-2026-1003', ?, ?, 'dedicated', DATE_SUB(CURDATE(), INTERVAL 34 DAY), DATE_ADD(CURDATE(), INTERVAL 60 DAY), 3200, 750, 3950, 'paid', 'active', 1, ?)`,
      [plotIds['BOG-A1'], customerTanvirId, JSON.stringify({ model: 'dedicated', riskDisclosed: true })]
    );
    const [bk4] = await connection.query(
      `INSERT INTO plot_bookings (booking_code, plot_id, customer_id, allocation_model, start_date, end_date, rent_amount_bdt, service_fee_bdt, total_amount_bdt, payment_status, status, contract_accepted, terms_snapshot_json)
       VALUES ('BK-2026-1004', ?, ?, 'dedicated', DATE_SUB(CURDATE(), INTERVAL 14 DAY), DATE_ADD(CURDATE(), INTERVAL 80 DAY), 1600, 400, 2000, 'paid', 'active', 1, ?)`,
      [plotIds['BOG-B1'], customerNusratId, JSON.stringify({ model: 'dedicated', riskDisclosed: true })]
    );

    // Cycle 1: Tanvir's Tomato at Savar A1 — Fruiting (Stage 7, 78%)
    const [cyc1] = await connection.query(
      `INSERT INTO farming_cycles (cycle_code, booking_id, customer_id, farm_id, plot_id, crop_id, variety_id, assigned_farmer_id, planting_date, estimated_harvest_date, status, current_stage_order, current_stage_name, progress_percent, expected_yield_kg, cultivation_cost_bdt, health_status)
       VALUES ('CYC-2026-001', ?, ?, ?, ?, ?, ?, ?, DATE_SUB(CURDATE(), INTERVAL 60 DAY), DATE_ADD(CURDATE(), INTERVAL 25 DAY), 'fruiting', 7, 'Fruiting', 78, 48.00, 2800.00, 'healthy')`,
      [bk1.insertId, customerTanvirId, farmIds['savar-green-valley'], plotIds['SAV-A1'], cropIds['tomato'], varietyIds['tomato'], farmerKarimId]
    );

    // Cycle 2: Tanvir's Spinach at Savar A2 — Harvest Ready (Stage 8, 95%) with verified harvest ready for decision!
    const [cyc2] = await connection.query(
      `INSERT INTO farming_cycles (cycle_code, booking_id, customer_id, farm_id, plot_id, crop_id, variety_id, assigned_farmer_id, planting_date, estimated_harvest_date, actual_harvest_date, status, current_stage_order, current_stage_name, progress_percent, expected_yield_kg, actual_yield_kg, cultivation_cost_bdt, health_status)
       VALUES ('CYC-2026-002', ?, ?, ?, ?, ?, ?, ?, DATE_SUB(CURDATE(), INTERVAL 43 DAY), DATE_SUB(CURDATE(), INTERVAL 1 DAY), CURDATE(), 'harvest_ready', 8, 'Harvest Ready', 95, 30.00, 32.50, 1400.00, 'healthy')`,
      [bk2.insertId, customerTanvirId, farmIds['savar-green-valley'], plotIds['SAV-A2'], cropIds['spinach'], varietyIds['spinach'], farmerKarimId]
    );

    // Cycle 3: Tanvir's Potato at Bogura A1 — Growing (Stage 5, 55%)
    const [cyc3] = await connection.query(
      `INSERT INTO farming_cycles (cycle_code, booking_id, customer_id, farm_id, plot_id, crop_id, variety_id, assigned_farmer_id, planting_date, estimated_harvest_date, status, current_stage_order, current_stage_name, progress_percent, expected_yield_kg, cultivation_cost_bdt, health_status)
       VALUES ('CYC-2026-003', ?, ?, ?, ?, ?, ?, ?, DATE_SUB(CURDATE(), INTERVAL 32 DAY), DATE_ADD(CURDATE(), INTERVAL 58 DAY), 'growing', 5, 'Vegetative Growth', 55, 102.00, 3900.00, 'healthy')`,
      [bk3.insertId, customerTanvirId, farmIds['bogura-golden-soil'], plotIds['BOG-A1'], cropIds['potato'], varietyIds['potato'], farmerRahimId]
    );

    // Cycle 4: Nusrat's Chili at Bogura B1 — Germination (Stage 3, 33%)
    const [cyc4] = await connection.query(
      `INSERT INTO farming_cycles (cycle_code, booking_id, customer_id, farm_id, plot_id, crop_id, variety_id, assigned_farmer_id, planting_date, estimated_harvest_date, status, current_stage_order, current_stage_name, progress_percent, expected_yield_kg, cultivation_cost_bdt, health_status)
       VALUES ('CYC-2026-004', ?, ?, ?, ?, ?, ?, ?, DATE_SUB(CURDATE(), INTERVAL 12 DAY), DATE_ADD(CURDATE(), INTERVAL 78 DAY), 'planting', 3, 'Germination', 33, 24.00, 2600.00, 'healthy')`,
      [bk4.insertId, customerNusratId, farmIds['bogura-golden-soil'], plotIds['BOG-B1'], cropIds['chili'], varietyIds['chili'], farmerRahimId]
    );

    // Cycle 5: Nusrat's Completed Cucumber Cycle at Gazipur A1
    const [cyc5] = await connection.query(
      `INSERT INTO farming_cycles (cycle_code, booking_id, customer_id, farm_id, plot_id, crop_id, variety_id, assigned_farmer_id, planting_date, estimated_harvest_date, actual_harvest_date, status, current_stage_order, current_stage_name, progress_percent, expected_yield_kg, actual_yield_kg, cultivation_cost_bdt, health_status)
       VALUES ('CYC-2026-005', NULL, ?, ?, ?, ?, ?, ?, DATE_SUB(CURDATE(), INTERVAL 70 DAY), DATE_SUB(CURDATE(), INTERVAL 12 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'completed', 9, 'Harvest Completed', 100, 50.00, 54.00, 2200.00, 'healthy')`,
      [customerNusratId, farmIds['gazipur-eco-terrace'], plotIds['GAZ-A1'], cropIds['cucumber'], varietyIds['cucumber'], farmerKarimId]
    );

    // 7. Farming Tasks & Evidence (realistic mix including pending verification for Admin!)
    const tomatoTasks = [
      [1, 'Prepare raised soil beds & apply vermicompost', 'land_preparation', -62, 'completed', 'approved'],
      [2, 'Transplant BARI Tomato-14 seedlings', 'planting', -60, 'completed', 'approved'],
      [3, 'Check root establishment & drip moisture', 'watering', -50, 'completed', 'approved'],
      [4, 'Install bamboo trellis stakes & tie stems', 'maintenance', -38, 'completed', 'approved'],
      [5, 'Apply organic NPK & calcium foliar boost', 'fertilizing', -26, 'completed', 'approved'],
      [6, 'Inspect flowering clusters & pollination', 'monitoring', -14, 'completed', 'approved'],
      [7, 'Fruit cluster sizing & pest inspection', 'pest_control', -2, 'needs_review', 'pending_review'],
      [8, 'Final maturity check before harvest', 'harvest_prep', 14, 'pending', 'unsubmitted'],
      [9, 'Harvest ripe Grade-A tomatoes', 'harvest', 25, 'pending', 'unsubmitted'],
    ];

    for (const [stageOrd, title, tType, dayOffset, status, vStatus] of tomatoTasks) {
      const [tRes] = await connection.query(
        `INSERT INTO farming_tasks (cycle_id, farm_id, plot_id, assigned_farmer_id, stage_order, title, task_type, instructions, scheduled_date, completed_at, status, verification_status, verified_by, verified_at, xp_reward)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, DATE_ADD(CURDATE(), INTERVAL ? DAY), ?, ?, ?, ?, ?, 60)`,
        [
          cyc1.insertId, farmIds['savar-green-valley'], plotIds['SAV-A1'], farmerKarimId, stageOrd, title, tType,
          `Follow Savar Green Valley SOP for ${title}. Upload clear daylight field photo with plot marker SAV-A1.`,
          dayOffset,
          status === 'completed' || status === 'needs_review' ? new Date() : null,
          status, vStatus,
          vStatus === 'approved' ? adminId : null,
          vStatus === 'approved' ? new Date() : null,
        ]
      );

      if (status === 'completed' || status === 'needs_review') {
        await connection.query(
          `INSERT INTO task_evidence (task_id, farmer_id, description, media_urls_json, used_materials_json, input_quantity, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            tRes.insertId, farmerKarimId,
            `Completed "${title}" on plot SAV-A1. Plants show vigorous foliage and uniform cluster development.`,
            JSON.stringify(['https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80']),
            JSON.stringify(['Vermicompost', 'Neem Bio-Spray']),
            stageOrd === 5 ? '2.5 kg organic NPK + 400ml Calcium spray' : 'Standard field kit',
            'Zero pest damage observed; drip pressure verified at 1.2 bar.',
          ]
        );
      }

      if (vStatus === 'approved') {
        await connection.query(
          `INSERT INTO crop_growth_logs (cycle_id, task_id, stage_order, stage_name, observation_type, title, summary, media_url, recorded_by)
           VALUES (?, ?, ?, ?, 'verified_activity', ?, ?, ?, ?)`,
          [
            cyc1.insertId, tRes.insertId, stageOrd, DEFAULT_STAGES[stageOrd - 1].name,
            title,
            `Verified by Farm Admin: ${title} completed by Abdul Karim on Plot SAV-A1.`,
            'https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=800&q=80',
            adminId,
          ]
        );
      }
    }

    // Tasks for Potato (Cycle 3 — assigned to Rahim)
    const potatoTasks = [
      [1, 'Deep plough Bogura silt loam & ridge beds', 'land_preparation', -34, 'completed', 'approved'],
      [2, 'Plant sprouted BADC Diamant seed tubers', 'planting', -32, 'completed', 'approved'],
      [5, 'First earthing-up & furrow irrigation', 'watering', 0, 'in_progress', 'unsubmitted'],
      [6, 'Inspect canopy for early/late blight', 'disease_check', 5, 'pending', 'unsubmitted'],
    ];
    for (const [stageOrd, title, tType, dayOffset, status, vStatus] of potatoTasks) {
      await connection.query(
        `INSERT INTO farming_tasks (cycle_id, farm_id, plot_id, assigned_farmer_id, stage_order, title, task_type, instructions, scheduled_date, status, verification_status, verified_by, verified_at, xp_reward)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, DATE_ADD(CURDATE(), INTERVAL ? DAY), ?, ?, ?, ?, 60)`,
        [cyc3.insertId, farmIds['bogura-golden-soil'], plotIds['BOG-A1'], farmerRahimId, stageOrd, title, tType, `Bogura plot BOG-A1 SOP: ${title}.`, dayOffset, status, vStatus, vStatus === 'approved' ? adminId : null, vStatus === 'approved' ? new Date() : null]
      );
    }

    // Tasks for Chili (Cycle 4 — assigned to Rahim)
    await connection.query(
      `INSERT INTO farming_tasks (cycle_id, farm_id, plot_id, assigned_farmer_id, stage_order, title, task_type, instructions, scheduled_date, status, verification_status, xp_reward)
       VALUES (?, ?, ?, ?, 4, 'Apply straw mulch & check seedling vigor', 'maintenance', 'Inspect Bogura Chili Plot BOG-B1 for thrips and mulch around root zone.', CURDATE(), 'pending', 'unsubmitted', 50)`,
      [cyc4.insertId, farmIds['bogura-golden-soil'], plotIds['BOG-B1'], farmerRahimId]
    );

    // 8. Farming Expenses
    const expensesData = [
      [cyc1.insertId, farmIds['savar-green-valley'], 'Seeds & Seedlings', 'BARI Tomato-14 hybrid nursery trays', 650, 40, 'seedlings'],
      [cyc1.insertId, farmIds['savar-green-valley'], 'Fertilizer', 'Vermicompost & Calcium foliar mix', 820, 15, 'kg'],
      [cyc1.insertId, farmIds['savar-green-valley'], 'Labor & Support', 'Bamboo trellising and drip setup', 1330, 1, 'lot'],
      [cyc3.insertId, farmIds['bogura-golden-soil'], 'Seed Tubers', 'BADC Grade-A Diamant potato tubers', 1800, 12, 'kg'],
      [cyc3.insertId, farmIds['bogura-golden-soil'], 'Irrigation & Soil', 'Ridge forming & organic manure', 1450, 1, 'lot'],
    ];
    for (const [cid, fid, cat, desc, amt, qty, unit] of expensesData) {
      await connection.query(
        `INSERT INTO farming_expenses (cycle_id, farm_id, category, description, amount_bdt, quantity, unit, incurred_date, recorded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, DATE_SUB(CURDATE(), INTERVAL 15 DAY), ?)`,
        [cid, fid, cat, desc, amt, qty, unit, adminId]
      );
    }

    // 9. Harvests, Inventory & Marketplace Listings
    // Harvest 1: Tanvir's verified Spinach harvest (32.5 kg, approved, decision pending so Tanvir can test Deliver / Buyback / List!)
    await connection.query(
      `INSERT INTO harvests (harvest_code, cycle_id, crop_id, customer_id, farmer_id, actual_harvest_date, harvested_quantity_kg, quality_grade, product_images_json, farmer_notes, verification_status, verified_by, verified_at, buyback_price_per_kg, decision_status)
       VALUES ('HRV-2026-001', ?, ?, ?, ?, CURDATE(), 32.50, 'A+', ?, 'Fresh morning-cut organic Palong Shak, washed and packed in ventilated crates.', 'approved', ?, NOW(), 42.00, 'pending')`,
      [cyc2.insertId, cropIds['spinach'], customerTanvirId, farmerKarimId, JSON.stringify(['https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=80']), adminId]
    );

    // Harvest 2: Nusrat's verified Cucumber harvest (54 kg, listed on marketplace)
    const [hrv2] = await connection.query(
      `INSERT INTO harvests (harvest_code, cycle_id, crop_id, customer_id, farmer_id, actual_harvest_date, harvested_quantity_kg, quality_grade, product_images_json, farmer_notes, verification_status, verified_by, verified_at, buyback_price_per_kg, decision_status, decided_at)
       VALUES ('HRV-2026-002', ?, ?, ?, ?, DATE_SUB(CURDATE(), INTERVAL 10 DAY), 54.00, 'A+', ?, 'Crisp trellis cucumbers harvested from Gazipur Terrace A1.', 'approved', ?, DATE_SUB(NOW(), INTERVAL 9 DAY), 46.00, 'listed_on_marketplace', DATE_SUB(NOW(), INTERVAL 8 DAY))`,
      [cyc5.insertId, cropIds['cucumber'], customerNusratId, farmerKarimId, JSON.stringify(['https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?auto=format&fit=crop&w=800&q=80']), adminId]
    );

    // Inventory & Marketplace Listings (Customer-owned + AgroVerse-owned)
    const listingsSeed = [
      {
        harvestId: hrv2.insertId, ownerId: customerNusratId, ownerType: 'customer', crop: 'cucumber',
        title: 'Fresh Pesticide-Safe Trellis Cucumber (Gazipur)',
        desc: 'Harvested directly from Gazipur Eco Terrace Plot A1. Crisp, sweet, and zero chemical residue.',
        cat: 'Vine Vegetable', grade: 'A+', price: 62, qty: 44, loc: 'Kapasia, Gazipur', div: 'Dhaka', agroOwned: 0,
        img: 'https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?auto=format&fit=crop&w=800&q=80',
      },
      {
        harvestId: null, ownerId: adminId, ownerType: 'agroverse', crop: 'tomato',
        title: 'AgroVerse Verified Vine-Ripened BARI Tomatoes',
        desc: 'Directly sourced via AgroVerse Savar Green Valley buyback pool. Grade A+ sorting.',
        cat: 'Fruit Vegetable', grade: 'A+', price: 78, qty: 120, loc: 'Savar, Dhaka', div: 'Dhaka', agroOwned: 1,
        img: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80',
      },
      {
        harvestId: null, ownerId: adminId, ownerType: 'agroverse', crop: 'potato',
        title: 'Bogura Diamant Farm-Fresh Potatoes (5kg+ Packs)',
        desc: 'Clean alluvial-soil potatoes graded at Bogura Golden Soil Agro Estate.',
        cat: 'Root & Tuber', grade: 'A', price: 46, qty: 260, loc: 'Sherpur, Bogura', div: 'Rajshahi', agroOwned: 1,
        img: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80',
      },
      {
        harvestId: null, ownerId: adminId, ownerType: 'agroverse', crop: 'rice',
        title: 'Jashore Aromatic Chinigura Rice (Single-Farm Traceable)',
        desc: 'Sun-dried, freshly milled fragrant Chinigura paddy from Jashore Fresh Harvest Park.',
        cat: 'Grain & Cereal', grade: 'A+', price: 115, qty: 180, loc: 'Chougachha, Jashore', div: 'Khulna', agroOwned: 1,
        img: 'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=800&q=80',
      },
      {
        harvestId: null, ownerId: customerNusratId, ownerType: 'customer', crop: 'carrot',
        title: 'Sweet Winter Kuroda Carrots (Organic Beds)',
        desc: 'Crunchy, bright orange carrots harvested from sandy organic beds.',
        cat: 'Root & Tuber', grade: 'A', price: 72, qty: 35, loc: 'Savar, Dhaka', div: 'Dhaka', agroOwned: 0,
        img: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=800&q=80',
      },
      {
        harvestId: null, ownerId: adminId, ownerType: 'agroverse', crop: 'chili',
        title: 'Bogura Green & Red Heritage Chilies',
        desc: 'Hand-picked spicy chilies with farm-to-door cold packaging.',
        cat: 'Spice Crop', grade: 'A', price: 145, qty: 55, loc: 'Sherpur, Bogura', div: 'Rajshahi', agroOwned: 1,
        img: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=800&q=80',
      },
    ];

    const listingIds = [];
    const invIds = [];
    for (const l of listingsSeed) {
      const [invRes] = await connection.query(
        `INSERT INTO inventory (harvest_id, owner_id, crop_id, owner_type, quality_grade, total_quantity_kg, available_quantity_kg, unit_price_bdt, pickup_location, delivery_available)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [l.harvestId, l.ownerId, cropIds[l.crop], l.ownerType, l.grade, l.qty, l.qty, l.price, l.loc]
      );
      invIds.push(invRes.insertId);
      const [lstRes] = await connection.query(
        `INSERT INTO marketplace_listings (inventory_id, seller_id, crop_id, title, description, category, quality_grade, price_per_kg, available_quantity_kg, images_json, pickup_location, division, delivery_available, is_agroverse_owned, quality_verified)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 1)`,
        [invRes.insertId, l.ownerId, cropIds[l.crop], l.title, l.desc, l.cat, l.grade, l.price, l.qty, JSON.stringify([l.img]), l.loc, l.div, l.agroOwned]
      );
      listingIds.push(lstRes.insertId);
    }

    // 10. Sample Completed Order + Review
    const [ord1] = await connection.query(
      `INSERT INTO orders (order_code, buyer_id, subtotal_bdt, delivery_fee_bdt, commission_bdt, total_amount_bdt, payment_method, payment_status, fulfillment_type, delivery_address, status)
       VALUES ('ORD-2026-5001', ?, 620.00, 80.00, 31.00, 700.00, 'wallet', 'paid', 'delivery', 'House 12, Dhanmondi 27, Dhaka', 'delivered')`,
      [customerTanvirId]
    );
    await connection.query(
      `INSERT INTO order_items (order_id, listing_id, inventory_id, seller_id, crop_name, quantity_kg, unit_price_bdt, subtotal_bdt)
       VALUES (?, ?, ?, ?, 'Cucumber', 10.00, 62.00, 620.00)`,
      [ord1.insertId, listingIds[0], invIds[0], customerNusratId]
    );
    await connection.query(
      `INSERT INTO reviews (order_id, listing_id, reviewer_id, seller_id, rating, comment)
       VALUES (?, ?, ?, ?, 5, 'Super crisp cucumbers! Arrived fresh within 6 hours of Gazipur harvest.')`,
      [ord1.insertId, listingIds[0], customerTanvirId, customerNusratId]
    );

    // 11. Wallet Transactions & Pending Manual Payment Record
    const [[tanvirWallet]] = await connection.query('SELECT id FROM wallets WHERE user_id = ?', [customerTanvirId]);
    await connection.query(
      `INSERT INTO wallet_transactions (wallet_id, user_id, reference_code, idempotency_key, tx_type, direction, amount_bdt, balance_before_bdt, balance_after_bdt, status, description)
       VALUES
       (?, ?, 'WTX-SEED-001', 'seed-dep-1', 'deposit', 'credit', 32000.00, 0.00, 32000.00, 'completed', 'Initial bKash wallet top-up'),
       (?, ?, 'WTX-SEED-002', 'seed-bk-1', 'booking_payment', 'debit', 6300.00, 32000.00, 25700.00, 'completed', 'Plot leases for SAV-A1, SAV-A2 & BOG-A1'),
       (?, ?, 'WTX-SEED-003', 'seed-ord-1', 'marketplace_purchase', 'debit', 700.00, 25700.00, 25000.00, 'completed', 'Marketplace order ORD-2026-5001')`,
      [tanvirWallet.id, customerTanvirId, tanvirWallet.id, customerTanvirId, tanvirWallet.id, customerTanvirId]
    );

    await connection.query(
      `INSERT INTO payment_records (user_id, gateway, external_tx_id, idempotency_key, amount_bdt, purpose, sender_account, status)
       VALUES (?, 'bkash', 'BKS9823410AG', 'seed-pay-pending-1', 5000.00, 'wallet_deposit', '01911000005', 'pending')`,
      [customerTanvirId]
    );

    // 12. Game Achievements
    const achievements = [
      ['first_plot', 'Land Steward', 'Reserved your very first physical farm plot on AgroVerse.', 'map-pin', 150, 'plots_booked', 1],
      ['first_cycle', 'Seed Planter', 'Started your first real-world farming cycle.', 'sprout', 200, 'cycles_started', 1],
      ['verified_harvest', 'First Harvest', 'Completed a verified real-world harvest.', 'wheat', 350, 'harvests_completed', 1],
      ['market_trader', 'Agro Merchant', 'Completed a transaction on the AgroVerse Marketplace.', 'store', 250, 'marketplace_trades', 1],
      ['multi_crop', 'Crop Diversifier', 'Cultivated 3 or more distinct crops across Bangladesh.', 'award', 400, 'distinct_crops', 3],
      ['eco_champion', 'Organic Guardian', 'Reached 1,000+ Farming XP through verified cycles.', 'trophy', 500, 'xp_total', 1000],
    ];
    const achIds = {};
    for (const [code, name, desc, icon, xp, cType, cVal] of achievements) {
      const [aRes] = await connection.query(
        'INSERT INTO game_achievements (code, name, description, icon, xp_reward, criteria_type, criteria_value) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [code, name, desc, icon, xp, cType, cVal]
      );
      achIds[code] = aRes.insertId;
    }
    await connection.query(
      'INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?), (?, ?), (?, ?), (?, ?), (?, ?)',
      [customerTanvirId, achIds['first_plot'], customerTanvirId, achIds['first_cycle'], customerNusratId, achIds['first_plot'], customerNusratId, achIds['verified_harvest'], customerNusratId, achIds['eco_champion']]
    );

    // 13. Notifications
    await connection.query(
      `INSERT INTO notifications (user_id, type, title, message, link) VALUES
       (?, 'harvest_approved', 'Spinach Harvest Verified (32.5 kg)!', 'Your Savar Plot A2 Spinach harvest is Grade A+ verified. Choose delivery, buyback, or marketplace listing.', '/harvests'),
       (?, 'stage_update', 'Tomato Cycle Entered Fruiting Stage', 'Abdul Karim completed flowering inspection on Plot SAV-A1. Virtual farm updated!', '/virtual-farm'),
       (?, 'verification_needed', 'New Field Evidence Awaiting Review', 'Farmer Abdul Karim submitted evidence for Tomato Cycle CYC-2026-001.', '/admin/verifications'),
       (?, 'payment_pending', 'Manual bKash Deposit Pending Verification', 'Tanvir Hasan submitted a ৳5,000 bKash deposit (Ref: BKS9823410AG).', '/admin/verifications')`,
      [customerTanvirId, customerTanvirId, adminId, adminId]
    );

    // 14. System Settings
    const settings = [
      ['platform_commission_percent', '5', 'number', 'finance', 'Marketplace sales commission percentage retained by AgroVerse'],
      ['delivery_base_fee_bdt', '80', 'number', 'logistics', 'Base home delivery fee inside Dhaka division (BDT)'],
      ['manual_payment_verification', 'true', 'boolean', 'payments', 'Allow manual bKash/Nagad/Bank payment verification during rollout'],
      ['bkash_merchant_number', '01700-000888', 'string', 'payments', 'AgroVerse bKash Merchant Account Number'],
      ['nagad_merchant_number', '01800-000999', 'string', 'payments', 'AgroVerse Nagad Merchant Account Number'],
      ['sslcommerz_mode', 'sandbox', 'string', 'payments', 'SSLCommerz gateway mode (sandbox or live)'],
      ['risk_disclosure_text', 'Agricultural production depends on natural weather, soil, and biological conditions. AgroVerse provides transparent tracking and verified agronomy but does not guarantee crop yields or financial returns.', 'string', 'legal', 'Mandatory pre-booking agricultural risk disclosure'],
    ];
    for (const [key, val, type, cat, desc] of settings) {
      await connection.query(
        'INSERT INTO system_settings (setting_key, setting_value, value_type, category, description, updated_by) VALUES (?, ?, ?, ?, ?, ?)',
        [key, val, type, cat, desc, superAdminId]
      );
    }

    // 15. Initial Audit Log
    await connection.query(
      `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, details_json, ip_address)
       VALUES (?, 'super_admin', 'SYSTEM_SEEDED', 'system', 'agroverse', ?, '127.0.0.1')`,
      [superAdminId, JSON.stringify({ farms: 4, plots: 14, crops: 12, cycles: 5 })]
    );

    await connection.commit();
    console.log('AgroVerse realistic seed data inserted successfully!');
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  seed().catch((err) => {
    console.error('Seeding failed:', err);
    process.exit(1);
  });
}

module.exports = { seed };
