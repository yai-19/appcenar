const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const CommerceType = require('../models/CommerceType');

const ICON_DIR = '/uploads/commerce-types/';

// Borra del disco una imagen guardada (ruta tipo "/uploads/commerceTypes/xxx.png")
const removeFile = (publicPath) => {
  if (publicPath) fs.unlink(path.join(__dirname, '..', '..', 'public', publicPath), () => {});
};

// Devuelve el tipo o lanza 404 (Express 5 captura errores async solos)
const findOr404 = async (id) => {
  const type = mongoose.isValidObjectId(id) ? await CommerceType.findById(id).lean() : null;
  if (!type) {
    const err = new Error('El tipo de comercio no existe');
    err.status = 404;
    throw err;
  }
  return type;
};

// Cantidad de comercios por tipo. Hasta que exista el modelo Commerce devuelve 0.
const countCommerces = async (typeId) => {
  const Commerce = mongoose.models.Commerce;
  return Commerce ? Commerce.countDocuments({ commerceType: typeId }) : 0;
};

// Si la validación falla: borra la imagen subida, guarda errores y datos viejos
const handleValidation = (req, res, redirectTo) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return false;
  if (req.file) removeFile(ICON_DIR + req.file.filename);
  errors.array().forEach((e) => req.flash('error', e.msg));
  req.session.old = req.body;
  res.redirect(redirectTo);
  return true;
};

// GET /admin/commerce-types
exports.index = async (_req, res) => {
  const types = await CommerceType.find().sort({ name: 1 }).lean();
  for (const t of types) t.commercesCount = await countCommerces(t._id);
  res.render('commerce-types/index', { title: 'Tipos de comercio', types });
};

// GET /admin/commerce-types/new
exports.newForm = (_req, res) => {
  res.render('commerce-types/form', {
    title: 'Nuevo tipo de comercio',
    isEdit: false,
    action: '/admin/commerce-types',
  });
};

// POST /admin/commerce-types
exports.create = async (req, res) => {
  if (handleValidation(req, res, '/admin/commerce-types/new')) return;

  // El icono es obligatorio al crear
  if (!req.file) {
    req.flash('error', 'El icono es obligatorio');
    req.session.old = req.body;
    return res.redirect('/admin/commerce-types/new');
  }

  try {
    await CommerceType.create({
      name: req.body.name,
      description: req.body.description,
      icon: ICON_DIR + req.file.filename,
    });
  } catch (err) {
    removeFile(ICON_DIR + req.file.filename);
    if (err.code === 11000) {
      req.flash('error', 'Ya existe un tipo de comercio con ese nombre');
      req.session.old = req.body;
      return res.redirect('/admin/commerce-types/new');
    }
    throw err;
  }

  req.flash('success', 'Tipo de comercio creado correctamente');
  res.redirect('/admin/commerce-types');
};

// GET /admin/commerce-types/:id/edit
exports.editForm = async (req, res) => {
  const type = await findOr404(req.params.id);
  res.render('commerce-types/form', {
    title: 'Editar tipo de comercio',
    isEdit: true,
    action: `/admin/commerce-types/${type._id}`,
    type,
  });
};

// POST /admin/commerce-types/:id
exports.update = async (req, res) => {
  const { id } = req.params;
  if (handleValidation(req, res, `/admin/commerce-types/${id}/edit`)) return;

  let type;
  try {
    type = await findOr404(id);
  } catch (err) {
    if (req.file) removeFile(ICON_DIR + req.file.filename);
    throw err;
  }

  const data = { name: req.body.name, description: req.body.description };
  if (req.file) data.icon = ICON_DIR + req.file.filename; // el icono es opcional al editar

  try {
    await CommerceType.updateOne({ _id: id }, data, { runValidators: true });
  } catch (err) {
    if (req.file) removeFile(ICON_DIR + req.file.filename);
    if (err.code === 11000) {
      req.flash('error', 'Ya existe un tipo de comercio con ese nombre');
      req.session.old = req.body;
      return res.redirect(`/admin/commerce-types/${id}/edit`);
    }
    throw err;
  }

  if (req.file) removeFile(type.icon); // borra el icono anterior
  req.flash('success', 'Tipo de comercio actualizado correctamente');
  res.redirect('/admin/commerce-types');
};

// POST /admin/commerce-types/:id/delete  (hard delete en cascada)
exports.remove = async (req, res) => {
  const type = await findOr404(req.params.id);

  // TODO cascada (cuando existan los modelos), en este orden:
  //   const commerces = await Commerce.find({ commerceType: type._id }).select('_id');
  //   const ids = commerces.map((c) => c._id);
  //   await Order.deleteMany({ commerce: { $in: ids } });
  //   await Favorite.deleteMany({ commerce: { $in: ids } });
  //   await Product.deleteMany({ commerce: { $in: ids } });
  //   await Category.deleteMany({ commerce: { $in: ids } });
  //   await User.deleteMany({ _id: { $in: commerces.map((c) => c.user) } });
  //   await Commerce.deleteMany({ _id: { $in: ids } });

  await CommerceType.deleteOne({ _id: type._id });
  removeFile(type.icon);

  req.flash('success', 'Tipo de comercio eliminado junto con sus comercios');
  res.redirect('/admin/commerce-types');
};