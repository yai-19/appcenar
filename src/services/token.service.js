const crypto = require('crypto');
const Token = require('../models/Token');
const AppError = require('../utils/AppError');

const hash = (raw) => crypto.createHash('sha256').update(raw).digest('hex');

// Crea un token nuevo (invalida los anteriores sin usar del mismo tipo). Devuelve el token en claro.
async function createToken(userId, type, minutes) {
  await Token.deleteMany({ user: userId, type, usedAt: null });
  const raw = crypto.randomBytes(32).toString('hex');
  await Token.create({
    user: userId,
    type,
    tokenHash: hash(raw),
    expiresAt: new Date(Date.now() + minutes * 60 * 1000),
  });
  return raw;
}

// Solo VERIFICA el token, no lo marca como usado (para mostrar la pantalla de nueva contraseña).
async function peekToken(raw, type) {
  const doc = await Token.findOne({ tokenHash: hash(String(raw || '')), type });
  if (!doc) throw new AppError(404, 'El enlace no es válido');
  if (doc.usedAt || doc.expiresAt < new Date()) throw new AppError(400, 'El enlace ya fue usado o expiró');
  return doc;
}

// Valida y MARCA como usado. 404 si no existe, 400 si expiró o ya se usó.
async function consumeToken(raw, type) {
  const doc = await peekToken(raw, type);
  doc.usedAt = new Date();
  await doc.save();
  return doc; // doc.user = id del usuario dueño del token
}

module.exports = { createToken, peekToken, consumeToken };