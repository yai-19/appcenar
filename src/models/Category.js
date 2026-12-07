const { Schema, model } = require('mongoose');

const categorySchema = new Schema(
  {
    commerce: { type: Schema.Types.ObjectId, ref: 'Commerce', required: true, index: true }, // _id del Commerce
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

module.exports = model('Category', categorySchema);
