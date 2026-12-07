const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const { getMyCommerce } = require('../services/orderOps.service');

const BASE = '/commerce/categories';

// Cada comercio solo ve y edita sus propias categorias
const findOwn = async (req, commerceId) => {
  const { id } = req.params;
  const category = mongoose.isValidObjectId(id) ? await Category.findOne({ _id: id, commerce: commerceId }).lean() : null;
  if (!category) throw new AppError(404, 'La categoría no existe');
  return category;
};

// GET /commerce/categories
exports.index = async (req, res) => {
  const commerce = await getMyCommerce(req.session.user.id);
  const categories = await Category.find({ commerce: commerce._id }).sort({ name: 1 }).lean();

  const rows = await Product.aggregate([
    { $match: { category: { $in: categories.map((c) => c._id) } } },
    { $group: { _id: '$category', n: { $sum: 1 } } },
  ]);
  const counts = new Map(rows.map((r) => [String(r._id), r.n]));

  res.render('commerce/categories/index', {
    title: 'Categorías',
    categories: categories.map((c) => ({
      id: String(c._id),
      name: c.name,
      description: c.description,
      productsCount: counts.get(String(c._id)) || 0,
    })),
  });
};

// GET /commerce/categories/new
exports.newForm = (_req, res) =>
  res.render('commerce/categories/form', { title: 'Nueva categoría', isEdit: false, action: BASE });

// POST /commerce/categories
exports.create = async (req, res) => {
  const commerce = await getMyCommerce(req.session.user.id);
  await Category.create({ commerce: commerce._id, name: req.body.name, description: req.body.description });
  req.flash('success', 'Categoría creada correctamente');
  res.redirect(BASE);
};

// GET /commerce/categories/:id/edit
exports.editForm = async (req, res) => {
  const commerce = await getMyCommerce(req.session.user.id);
  const category = await findOwn(req, commerce._id);
  res.render('commerce/categories/form', {
    title: 'Editar categoría',
    isEdit: true,
    action: `${BASE}/${category._id}`,
    category,
  });
};

// POST /commerce/categories/:id
exports.update = async (req, res) => {
  const commerce = await getMyCommerce(req.session.user.id);
  const category = await findOwn(req, commerce._id);
  await Category.updateOne(
    { _id: category._id },
    { name: req.body.name, description: req.body.description },
    { runValidators: true }
  );
  req.flash('success', 'Categoría actualizada correctamente');
  res.redirect(BASE);
};

// POST /commerce/categories/:id/delete  (se bloquea si tiene productos asociados)
exports.remove = async (req, res) => {
  const commerce = await getMyCommerce(req.session.user.id);
  const category = await findOwn(req, commerce._id);

  const products = await Product.countDocuments({ category: category._id });
  if (products > 0) {
    req.flash('error', 'La categoría tiene productos asociados. Elimina o cambia de categoría esos productos primero');
    return res.redirect(BASE);
  }

  await Category.deleteOne({ _id: category._id });
  req.flash('success', 'Categoría eliminada correctamente');
  res.redirect(BASE);
};
