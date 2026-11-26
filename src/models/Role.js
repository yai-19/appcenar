const { Schema, model } = require('mongoose');
const { ROLES } = require('../utils/constants');

const roleSchema = new Schema({
  name: { type: String, required: true, unique: true, enum: Object.values(ROLES) },
});

module.exports = model('Role', roleSchema);