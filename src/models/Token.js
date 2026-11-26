const { Schema, model } = require('mongoose');

// Activación de cuenta y reset de contraseña. Se guarda el hash, nunca el token en claro.
const tokenSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tokenHash: { type: String, required: true, unique: true },
    type: { type: String, enum: ['activation', 'reset'], required: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = model('Token', tokenSchema);