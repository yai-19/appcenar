const { Schema, model } = require('mongoose');

const userSchema = new Schema(
  {
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    userName: { type: String, required: true, unique: true, trim: true, lowercase: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    // select:false -> en el login se pide con .select('+password')
    password: { type: String, required: true, select: false },
    phone: { type: String, trim: true },
    profileImage: { type: String },
    cedula: { type: String, trim: true }, // solo administradores
    role: { type: Schema.Types.ObjectId, ref: 'Role', required: true },
    isActive: { type: Boolean, default: false }, // todo usuario nace inactivo
    isDefault: { type: Boolean, default: false }, // admin por defecto, no modificable
    isAvailable: { type: Boolean, default: true }, // solo aplica a Delivery
  },
  { timestamps: true }
);

module.exports = model('User', userSchema);