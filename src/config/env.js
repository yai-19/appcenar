const path = require('path');
const dotenv = require('dotenv');

const env = process.env.NODE_ENV || 'development';

// Carga .env.development o .env.qa según NODE_ENV
dotenv.config({ path: path.join(__dirname, '..', '..', `.env.${env}`), quiet: true });

module.exports = {
  env,
  port: Number(process.env.PORT) || 3001,
  mongoUri: process.env.MONGO_URI,
  sessionSecret: process.env.SESSION_SECRET || 'dev-secret',
  admin: {
    userName: process.env.ADMIN_USERNAME || 'admin',
    email: process.env.ADMIN_EMAIL || 'admin@appcenar.com',
    password: process.env.ADMIN_PASSWORD || 'Admin123*',
  },
};