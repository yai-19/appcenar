const mongoose = require('mongoose');

// Carga un modelo que crea otra persona (Luis: Product, Category, Configuration).
// Devuelve null si el archivo todavia no existe, en vez de tumbar la app.
module.exports = (name) => {
  if (mongoose.models[name]) return mongoose.models[name];
  try {
    return require(`../models/${name}`);
  } catch (err) {
    const missing = err.code === 'MODULE_NOT_FOUND' && err.message.split('\n')[0].includes(`models/${name}`);
    if (missing) return null;
    throw err;
  }
};
