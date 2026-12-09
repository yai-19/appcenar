const { body } = require('express-validator');

const configRules = [
  body('itbis')
    .trim()
    .notEmpty().withMessage('El ITBIS es requerido')
    .bail()
    .isFloat({ min: 0, max: 100 }).withMessage('El ITBIS debe ser un número entre 0 y 100'),
];

const categoryRules = [
  body('name').trim().notEmpty().withMessage('El nombre de la categoría es requerido'),
  body('description').trim().notEmpty().withMessage('La descripción de la categoría es requerida'),
];

const productFields = [
  body('name').trim().notEmpty().withMessage('El nombre del producto es requerido'),
  body('description').trim().notEmpty().withMessage('La descripción del producto es requerida'),
  body('price')
    .trim()
    .notEmpty().withMessage('El precio es requerido')
    .bail()
    .isFloat({ min: 0 }).withMessage('El precio debe ser un número mayor o igual a 0'),
  body('categoryId').isMongoId().withMessage('Debes seleccionar una categoría'),
];

// Al crear, la imagen es obligatoria; al editar es opcional
const productCreateRules = [
  ...productFields,
  body('image').custom((_v, { req }) => Boolean(req.file)).withMessage('La foto del producto es requerida'),
];
const productUpdateRules = [...productFields];

module.exports = { configRules, categoryRules, productCreateRules, productUpdateRules };
