const { body } = require('express-validator');

// Todos los campos son requeridos, menos la foto
const profileRules = [
  body('firstName').trim().notEmpty().withMessage('El nombre es requerido'),
  body('lastName').trim().notEmpty().withMessage('El apellido es requerido'),
  body('phone').trim().notEmpty().withMessage('El teléfono es requerido'),
];

module.exports = { profileRules };