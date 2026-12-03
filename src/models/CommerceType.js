const { Schema, model } = require('mongoose');
module.exports = model('CommerceType', new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  description: { type: String, required: true, trim: true },
  icon: { type: String },
  isActive: { type: Boolean, default: true },
}, { timestamps: true }));