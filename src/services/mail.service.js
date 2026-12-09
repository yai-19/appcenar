const nodemailer = require('nodemailer');
const { smtp, resendApiKey } = require('../config/env');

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

// Envío por la API HTTP de Resend (Railway Hobby bloquea los puertos SMTP salientes).
// Con el remitente de prueba onboarding@resend.dev, Resend solo entrega al correo dueño de la cuenta.
async function sendWithResend({ to, subject, html }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: smtp.from || 'AppCenar <onboarding@resend.dev>', to, subject, html }),
  });
  if (!res.ok) throw new Error(`Resend respondió ${res.status}: ${await res.text()}`);
}

// Prioridad: Resend -> SMTP -> consola (sin configuración, útil en desarrollo).
async function sendMail({ to, subject, html }) {
  if (resendApiKey) return sendWithResend({ to, subject, html });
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