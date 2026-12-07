const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const { filePath } = require('../middlewares/upload');
const { getMyCommerce } = require('../services/orderOps.service');

const BASE = '/commerce/products';

const removeUploaded = (file) => {
  if (file) fs.unlink(file.path, () => {});
};
const removeStored = (rel) => {
  if (rel && rel.startsWith('/uploads/')) fs.unlink(path.join(__dirname, '..', '..', 'public', rel), () => {});
};

// Cada comercio solo ve y edita sus propios productos
const findOwn = async (req, commerceId) => {
  const { id } = req.params;
  const product = mongoose.isValidObjectId(id) ? await Product.findOne({ _id: id, commerce: commerceId }).lean() : null;
  if (!product) throw new AppError(404, 'El producto no existe');
  return product;
};

// El select solo muestra las categorias del comercio; selectedId marca la elegida
const categoryOptions = async (commerceId, selectedId) => {
  const categories = await Category.find({ commerce: commerceId }).sort({ name: 1 }).lean();
  return categories.map((c) => ({ id: String(c._id), name: c.name, selected: String(c._id) === String(selectedId || '') }));
};

// GET /commerce/products
exports.index = async (req, res) => {
  const commerce = await getMyCommerce(req.session.user.id);
  const products = await Product.find({ commerce: commerce._id }).sort({ name: 1 }).populate('category', 'name').lean();
  res.render('commerce/products/index', {
    title: 'Productos',
    products: products.map((p) => ({
      id: String(p._id),
      name: p.name,
      description: p.description,
      price: p.price,
      image: p.image,
      categoryName: p.category ? p.category.name : 'Sin categoría',
    })),
  });
};

// GET /commerce/products/new
exports.newForm = async (req, res) => {
  const commerce = await getMyCommerce(req.session.user.id);
  const categories = await categoryOptions(commerce._id, (res.locals.old || {}).categoryId);
  if (categories.length === 0) {
    req.flash('error', 'Primero debes crear al menos una categoría');
    return res.redirect('/commerce/categories/new');
  }
  res.render('commerce/products/form', { title: 'Nuevo producto', isEdit: false, action: BASE, categories });
};

// POST /commerce/products  (la foto es obligatoria)
exports.create = async (req, res) => {
  const commerce = await getMyCommerce(req.session.user.id);
  const category = await Category.findOne({ _id: req.body.categoryId, commerce: commerce._id }).lean();
  if (!category) {
    removeUploaded(req.file);
    req.flash('error', 'La categoría seleccionada no es válida');
    return res.redirect(`${BASE}/new`);
  }

  await Product.create({
    commerce: commerce._id,
    category: category._id,
    name: req.body.name,
    description: req.body.description,
    price: Number(req.body.price),
    image: filePath(req.file, 'products'),
  });
  req.flash('success', 'Producto creado correctamente');
  res.redirect(BASE);
};

// GET /commerce/products/:id/edit
exports.editForm = async (req, res) => {
  const commerce = await getMyCommerce(req.session.user.id);
  const product = await findOwn(req, commerce._id);
  const categories = await categoryOptions(commerce._id, (res.locals.old || {}).categoryId || product.category);
  res.render('commerce/products/form', {
    title: 'Editar producto',
    isEdit: true,
    action: `${BASE}/${product._id}`,
    product,
    categories,
  });
};

// POST /commerce/products/:id  (la foto es opcional: si no llega se conserva la actual)
exports.update = async (req, res) => {
  const commerce = await getMyCommerce(req.session.user.id);
  let product;
  try {
    product = await findOwn(req, commerce._id);
  } catch (err) {
    removeUploaded(req.file);
    throw err;
  }

  const category = await Category.findOne({ _id: req.body.categoryId, commerce: commerce._id }).lean();
  if (!category) {
    removeUploaded(req.file);
    req.flash('error', 'La categoría seleccionada no es válida');
    return res.redirect(`${BASE}/${product._id}/edit`);
  }

  const update = {
    category: category._id,
    name: req.body.name,
    description: req.body.description,
    price: Number(req.body.price),
  };
  if (req.file) update.image = filePath(req.file, 'products');

  await Product.updateOne({ _id: product._id }, update, { runValidators: true });
  if (req.file) removeStored(product.image);

  req.flash('success', 'Producto actualizado correctamente');
  res.redirect(BASE);
};

// POST /commerce/products/:id/delete
exports.remove = async (req, res) => {
  const commerce = await getMyCommerce(req.session.user.id);
  const product = await findOwn(req, commerce._id);
  await Product.deleteOne({ _id: product._id });
  removeStored(product.image);
  req.flash('success', 'Producto eliminado correctamente');
  res.redirect(BASE);
};
