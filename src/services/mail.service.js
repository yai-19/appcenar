const nodemailer = require('nodemailer');
const { smtp, resendApiKey } = require('../config/env');

let transporter;

// Transporte de Nodemailer que entrega el correo por la API HTTP de Resend.
// Railway (plan Hobby) bloquea los puertos SMTP salientes, por eso no se usa SMTP en producción.
// Con el remitente de prueba onboarding@resend.dev, Resend solo entrega al correo dueño de la cuenta.
const resendTransport = {
  name: 'resend',
  version: '1.0.0',
  send(mail, callback) {
    const { from, to, subject, html } = mail.data;
    fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, html }),
    })
      .then(async (res) => {
        const body = await res.text();
        if (!res.ok) throw new Error(`Resend respondió ${res.status}: ${body}`);
        callback(null, { messageId: JSON.parse(body).id, envelope: mail.message.getEnvelope() });
      })
      .catch(callback);
  },
};

// Prioridad: Resend -> SMTP -> ninguno (el correo se imprime en consola, útil en desarrollo).
function getTransporter() {
  if (transporter) return transporter;
  if (resendApiKey) {
    transporter = nodemailer.createTransport(resendTransport);
  } else if (smtp.host) {
    transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
    });
  }
  return transporter || null;
}

async function sendMail({ to, subject, html }) {
  const t = getTransporter();
  if (!t) {
    console.log(`\n[MAIL simulado]\nPara: ${to}\nAsunto: ${subject}\n${html}\n`);
    return;
  }
  await t.sendMail({ from: smtp.from || 'AppCenar <onboarding@resend.dev>', to, subject, html });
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