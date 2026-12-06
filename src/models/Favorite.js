const { Schema, model } = require('mongoose');

// Favoritos: solo comercios. "commerce" guarda el _id del documento Commerce.
const favoriteSchema = new Schema(
  {
    client: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    commerce: { type: Schema.Types.ObjectId, ref: 'Commerce', required: true },
  },
  { timestamps: true }
);

// Un cliente no puede tener el mismo comercio dos veces
favoriteSchema.index({ client: 1, commerce: 1 }, { unique: true });
favoriteSchema.index({ commerce: 1 });

module.exports = model('Favorite', favoriteSchema);
