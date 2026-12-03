const { body } = require('express-validator');

const baseRules = [
  body('firstName').trim().notEmpty().withMessage('El nombre es requerido'),
  body('lastName').trim().notEmpty().withMessage('El apellido es requerido'),
  body('cedula').trim().notEmpty().withMessage('La cédula es requerida'),
  body('email')
    .trim().notEmpty().withMessage('El correo es requerido').bail()
    .isEmail().withMessage('El correo no es válido'),
  body('userName').trim().notEmpty().withMessage('El nombre de usuario es requerido'),
];

// Crear: todos los campos son requeridos
const createAdminRules = [
  ...baseRules,
  body('password')
    .notEmpty().withMessage('La contraseña es requerida').bail()
    .isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres'),
  body('confirmPassword')
    .notEmpty().withMessage('Debes confirmar la contraseña').bail()
    .custom((value, { req }) => value === req.body.password).withMessage('Las contraseñas no coinciden'),
];

// Editar: la contraseña es opcional; si se escribe, debe coincidir con su confirmación
const updateAdminRules = [
  ...baseRules,
  body('password')
    .optional({ values: 'falsy' })
    .isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres'),
  body('confirmPassword')
    .if(body('password').notEmpty())
    .custom((value, { req }) => value === req.body.password).withMessage('Las contraseñas no coinciden'),
];

module.exports = { createAdminRules, updateAdminRules };