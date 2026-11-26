const mongoose = require('mongoose');
const { mongoUri, env } = require('./env');

const connectDB = async () => {
  if (!mongoUri) throw new Error(`Falta MONGO_URI: crea el archivo .env.${env}`);
  await mongoose.connect(mongoUri);
  console.log(`MongoDB conectado (${env}) -> base: ${mongoose.connection.name}`);
};

module.exports = connectDB;