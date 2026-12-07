const { Schema, model } = require('mongoose');

const productSchema = new Schema(
  {
    commerce: { type: Schema.Types.ObjectId, ref: 'Commerce', required: true, index: true }, // _id del Commerce
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = model('Product', productSchema);
