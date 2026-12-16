const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const requiredVars = ['SESSION_SECRET', 'COUNTER_API_KEY'];
const missing = requiredVars.filter((key) => !process.env[key]);

if (!process.env.DATABASE_URL && (!process.env.DB_HOST || !process.env.DB_NAME || !process.env.DB_USER)) {
  missing.push('DATABASE_URL (ou DB_HOST/DB_NAME/DB_USER)');
}

if (missing.length > 0) {
  console.error(`Variables d'environnement manquantes : ${missing.join(', ')}`);
  process.exit(1);
}

const nodeEnv = process.env.NODE_ENV || 'development';

module.exports = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv,
  isProd: nodeEnv === 'production',
  databaseUrl: process.env.DATABASE_URL || null,
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  },
  sessionSecret: process.env.SESSION_SECRET,
  counterApiKey: process.env.COUNTER_API_KEY,
  sessionMaxAgeMs: 2 * 60 * 60 * 1000, // limite: 2 heures
  resetCodeTtlMinutes: 15,
};