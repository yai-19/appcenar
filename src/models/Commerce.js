const { Schema, model } = require('mongoose');

const commerceSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    phone: { type: String, required: true, trim: true },
    openingTime: { type: String, required: true }, // "08:00"
    closingTime: { type: String, required: true }, // "22:00"
    commerceType: { type: Schema.Types.ObjectId, ref: 'CommerceType', required: true },
    logo: { type: String },
  },
  { timestamps: true }
);

module.exports = model('Commerce', commerceSchema);