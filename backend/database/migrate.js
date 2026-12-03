const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function migrate({ fresh = false } = {}) {
  const dbName = process.env.DB_NAME || 'agroverse';
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  try {
    if (fresh) {
      await connection.query(`DROP DATABASE IF EXISTS \`${dbName}\`;`);
    }
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await connection.query(`USE \`${dbName}\`;`);

    const schemaPath = path.join(__dirname, 'schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    await connection.query(sql);
    console.log(`AgroVerse MySQL schema applied successfully to database "${dbName}".`);
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  const fresh = process.argv.includes('--fresh');
  migrate({ fresh }).catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}

module.exports = { migrate };
