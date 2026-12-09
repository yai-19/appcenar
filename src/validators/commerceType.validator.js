const { body } = require('express-validator');

const commerceTypeRules = [
  body('name').trim().notEmpty().withMessage('El nombre es requerido'),
  body('description').trim().notEmpty().withMessage('La descripción es requerida'),
];

module.exports = { commerceTypeRules };