const { body } = require('express-validator');

const addressRules = [
  body('label').trim().notEmpty().withMessage('El nombre de la dirección es requerido'),
  body('street').trim().notEmpty().withMessage('La calle es requerida'),
  body('sector').trim().notEmpty().withMessage('El sector es requerido'),
  body('city').trim().notEmpty().withMessage('La ciudad es requerida'),
  body('reference').trim().notEmpty().withMessage('La referencia es requerida'),
];

module.exports = { addressRules };
