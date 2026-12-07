const { Schema, model } = require('mongoose');

const configurationSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, trim: true, uppercase: true },
    value: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

module.exports = model('Configuration', configurationSchema);
