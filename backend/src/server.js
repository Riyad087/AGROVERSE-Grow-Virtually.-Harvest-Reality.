const http = require('http');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const app = require('./app');
const { testConnection } = require('./config/db');
const { initSocket } = require('./config/socket');

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    await testConnection();
    console.log(`Connected to XAMPP MySQL database "${process.env.DB_NAME || 'agroverse'}"`);
  } catch (err) {
    console.error('Warning: MySQL connection error on startup:', err.message);
  }

  const httpServer = http.createServer(app);
  initSocket(httpServer, process.env.CLIENT_ORIGIN || 'http://localhost:5173');

  httpServer.listen(PORT, () => {
    console.log(`AgroVerse Backend + Socket.IO running on http://localhost:${PORT}`);
  });
}

start();
