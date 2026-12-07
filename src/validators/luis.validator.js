const { body } = require('express-validator');

const configRules = [
  body('itbis')
    .trim()
    .notEmpty().withMessage('El ITBIS es requerido')
    .bail()
    .isFloat({ min: 0, max: 100 }).withMessage('El ITBIS debe ser un número entre 0 y 100'),
];

module.exports = { configRules };
