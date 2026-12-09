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
  appUrl: process.env.APP_URL || 'http://localhost:3001',
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
  },
  // Brevo y Resend (API HTTP). Prioridad: Brevo -> Resend -> SMTP
  brevoApiKey: process.env.BREVO_API_KEY,
  resendApiKey: process.env.RESEND_API_KEY,
  admin: {
    userName: process.env.ADMIN_USERNAME || 'admin',
    email: process.env.ADMIN_EMAIL || 'admin@appcenar.com',
    password: process.env.ADMIN_PASSWORD || 'Admin123*',
  },
};