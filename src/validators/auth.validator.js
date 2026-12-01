const { body } = require('express-validator');

const loginRules = [
  body('userNameOrEmail').trim().notEmpty().withMessage('El correo o nombre de usuario es requerido'),
  body('password').notEmpty().withMessage('La contraseña es requerida'),
];

module.exports = { loginRules };