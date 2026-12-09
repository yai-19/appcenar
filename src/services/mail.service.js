const nodemailer = require('nodemailer');
const { smtp } = require('../config/env');

let transporter;
function getTransporter() {
  if (!smtp.host) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
    });
  }
  return transporter;
}

// Sin SMTP configurado, el correo se imprime en la consola (útil en desarrollo).
async function sendMail({ to, subject, html }) {
  const t = getTransporter();
  if (!t) {
    console.log(`\n[MAIL simulado]\nPara: ${to}\nAsunto: ${subject}\n${html}\n`);
    return;
  }
  await t.sendMail({ from: smtp.from, to, subject, html });
}

const sendActivationEmail = (to, name, link) =>
  sendMail({
    to,
    subject: 'Activa tu cuenta en AppCenar',
    html: `<p>Hola ${name || ''},</p><p>Activa tu cuenta haciendo clic aquí: <a href="${link}">${link}</a></p>`,
  });

const sendResetPasswordEmail = (to, name, link) =>
  sendMail({
    to,
    subject: 'Restablece tu contraseña en AppCenar',
    html: `<p>Hola ${name || ''},</p><p>Restablece tu contraseña aquí: <a href="${link}">${link}</a></p>`,
  });

module.exports = { sendMail, sendActivationEmail, sendResetPasswordEmail };