const { body } = require('express-validator');

const loginRules = [
  body('userNameOrEmail').trim().notEmpty().withMessage('El correo o nombre de usuario es requerido'),
  body('password').notEmpty().withMessage('La contraseña es requerida'),
];

// Registro de cliente o delivery (multipart/form-data). Todos los campos son requeridos.
const registerRules = [
  body('firstName').trim().notEmpty().withMessage('El nombre es requerido'),
  body('lastName').trim().notEmpty().withMessage('El apellido es requerido'),
  body('phone').trim().notEmpty().withMessage('El teléfono es requerido'),
  body('email')
    .trim().notEmpty().withMessage('El correo es requerido').bail()
    .isEmail().withMessage('El correo no es válido'),
  body('userName').trim().notEmpty().withMessage('El nombre de usuario es requerido'),
  body('role').isIn(['Client', 'Delivery']).withMessage('Debes seleccionar un rol: cliente o delivery'),
  body('password')
    .notEmpty().withMessage('La contraseña es requerida').bail()
    .isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres'),
  body('confirmPassword')
    .notEmpty().withMessage('Debes confirmar la contraseña').bail()
    .custom((value, { req }) => value === req.body.password).withMessage('Las contraseñas no coinciden'),
  body('profileImage').custom((_value, { req }) => {
    if (!req.file) throw new Error('La foto de perfil es requerida');
    return true;
  }),
];

const forgotRules = [
  body('userNameOrEmail').trim().notEmpty().withMessage('El correo o nombre de usuario es requerido'),
];

const resetRules = [
  body('password')
    .notEmpty().withMessage('La contraseña es requerida').bail()
    .isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres'),
  body('confirmPassword')
    .notEmpty().withMessage('Debes confirmar la contraseña').bail()
    .custom((value, { req }) => value === req.body.password).withMessage('Las contraseñas no coinciden'),
];

module.exports = { loginRules, registerRules, forgotRules, resetRules };