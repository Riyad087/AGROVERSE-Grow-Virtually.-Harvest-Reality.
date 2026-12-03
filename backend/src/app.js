const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { pool } = require('./config/db');
const { uploadDir } = require('./middleware/upload');
const { errorHandler } = require('./utils/errors');

const authRoutes = require('./routes/auth.routes');
const farmsRoutes = require('./routes/farms.routes');
const cropsRoutes = require('./routes/crops.routes');
const farmingRoutes = require('./routes/farming.routes');
const farmerRoutes = require('./routes/farmer.routes');
const harvestsRoutes = require('./routes/harvests.routes');
const marketplaceRoutes = require('./routes/marketplace.routes');
const walletRoutes = require('./routes/wallet.routes');
const gameRoutes = require('./routes/game.routes');
const adminRoutes = require('./routes/admin.routes');
const assistantRoutes = require('./routes/assistant.routes');

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Serve uploaded field photos & videos
app.use('/uploads', express.static(uploadDir));

app.get('/', (req, res) => {
  res.json({
    name: 'AgroVerse API',
    tagline: 'Grow Virtually. Harvest Reality.',
    version: '1.0.0',
  });
});

app.get('/api/health', async (req, res) => {
  try {
    const [[row]] = await pool.query('SELECT DATABASE() AS db, 1 AS ok');
    res.json({
      status: 'ok',
      database: row.db,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Mount domain modules
app.use('/api/auth', authRoutes);
app.use('/api', farmsRoutes);
app.use('/api', cropsRoutes);
app.use('/api', farmingRoutes);
app.use('/api', farmerRoutes);
app.use('/api', harvestsRoutes);
app.use('/api', marketplaceRoutes);
app.use('/api', walletRoutes);
app.use('/api', gameRoutes);
app.use('/api', adminRoutes);
app.use('/api', assistantRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use(errorHandler);

module.exports = app;
