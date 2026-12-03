const { body } = require('express-validator');

const time = (field, label) =>
  body(field)
    .notEmpty().withMessage(`La hora de ${label} es requerida`).bail()
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage(`La hora de ${label} no es válida`);

// Registro de comercio (multipart/form-data). Todos los campos son requeridos.
const registerCommerceRules = [
  body('name').trim().notEmpty().withMessage('El nombre del comercio es requerido'),
  body('phone').trim().notEmpty().withMessage('El teléfono es requerido'),
  body('email')
    .trim().notEmpty().withMessage('El correo es requerido').bail()
    .isEmail().withMessage('El correo no es válido'),
  body('userName').trim().notEmpty().withMessage('El nombre de usuario es requerido'),
  time('openingTime', 'apertura'),
  time('closingTime', 'cierre'),
  body('commerceType')
    .notEmpty().withMessage('Debes seleccionar un tipo de comercio').bail()
    .isMongoId().withMessage('El tipo de comercio no es válido'),
  body('password')
    .notEmpty().withMessage('La contraseña es requerida').bail()
    .isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres'),
  body('confirmPassword')
    .notEmpty().withMessage('Debes confirmar la contraseña').bail()
    .custom((value, { req }) => value === req.body.password).withMessage('Las contraseñas no coinciden'),
  body('logo').custom((_value, { req }) => {
    if (!req.file) throw new Error('El logo del comercio es requerido');
    return true;
  }),
];

// Perfil del comercio: todos son requeridos, menos el logo
const commerceProfileRules = [
  body('email')
    .trim().notEmpty().withMessage('El correo es requerido').bail()
    .isEmail().withMessage('El correo no es válido'),
  body('phone').trim().notEmpty().withMessage('El teléfono es requerido'),
  time('openingTime', 'apertura'),
  time('closingTime', 'cierre'),
];

module.exports = { registerCommerceRules, commerceProfileRules };