const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const CommerceType = require('../models/CommerceType');
const Commerce = require('../models/Commerce');
const AppError = require('../utils/AppError');
const escapeRegex = require('../utils/escapeRegex');
const { filePath } = require('../middlewares/upload');
const { deleteCommerceTypeCascade } = require('../services/commerceTypeCascade.service');

const BASE = '/admin/commerce-types';

// Borra del disco una imagen ya guardada (ruta tipo "/uploads/commerce-types/xxx.png")
const removePublicFile = (publicPath) => {
  if (publicPath) fs.unlink(path.join(__dirname, '..', '..', 'public', publicPath), () => {});
};
// Borra la imagen que Multer acaba de subir (cuando la operacion no se completa)
const discardUpload = (req) => {
  if (req.file) fs.unlink(req.file.path, () => {});
};

const findOr404 = async (id) => {
  const type = mongoose.isValidObjectId(id) ? await CommerceType.findById(id).lean() : null;
  if (!type) throw new AppError(404, 'El tipo de comercio no existe');
  return type;
};

// Nombre repetido sin importar mayusculas ("Comida" y "comida" son el mismo)
const nameTaken = (name, excludeId) =>
  CommerceType.exists({
    name: new RegExp(`^${escapeRegex(name.trim())}$`, 'i'),
    ...(excludeId && { _id: { $ne: excludeId } }),
  });

const backWithError = (req, res, message, to) => {
  discardUpload(req);
  req.flash('error', message);
  req.session.old = req.body;
  return res.redirect(to);
};

// GET /admin/commerce-types
exports.index = async (_req, res) => {
  const [types, counts] = await Promise.all([
    CommerceType.find().sort({ name: 1 }).lean(),
    Commerce.aggregate([{ $group: { _id: '$commerceType', total: { $sum: 1 } } }]),
  ]);
  const byType = Object.fromEntries(counts.map((c) => [String(c._id), c.total]));
  types.forEach((t) => (t.commercesCount = byType[String(t._id)] || 0));
  res.render('commerce-types/index', { title: 'Tipos de comercio', types });
};

// GET /admin/commerce-types/new
exports.newForm = (_req, res) => {
  res.render('commerce-types/form', { title: 'Nuevo tipo de comercio', isEdit: false, action: BASE });
};

// POST /admin/commerce-types   (Multer y validate ya corrieron en la ruta)
exports.create = async (req, res) => {
  if (!req.file) return backWithError(req, res, 'El icono es obligatorio', `${BASE}/new`);
  if (await nameTaken(req.body.name)) {
    return backWithError(req, res, 'Ya existe un tipo de comercio con ese nombre', `${BASE}/new`);
  }

  try {
    await CommerceType.create({
      name: req.body.name,
      description: req.body.description,
      icon: filePath(req.file, 'commerce-types'),
    });
  } catch (err) {
    discardUpload(req);
    if (err.code === 11000) {
      req.flash('error', 'Ya existe un tipo de comercio con ese nombre');
      req.session.old = req.body;
      return res.redirect(`${BASE}/new`);
    }
    throw err;
  }

  req.flash('success', 'Tipo de comercio creado correctamente');
  res.redirect(BASE);
};

// GET /admin/commerce-types/:id/edit
exports.editForm = async (req, res) => {
  const type = await findOr404(req.params.id);
  res.render('commerce-types/form', {
    title: 'Editar tipo de comercio',
    isEdit: true,
    action: `${BASE}/${type._id}`,
    type,
  });
};

// POST /admin/commerce-types/:id
exports.update = async (req, res) => {
  const { id } = req.params;
  let type;
  try {
    type = await findOr404(id);
  } catch (err) {
    discardUpload(req);
    throw err;
  }
  if (await nameTaken(req.body.name, type._id)) {
    return backWithError(req, res, 'Ya existe un tipo de comercio con ese nombre', `${BASE}/${id}/edit`);
  }

  const data = { name: req.body.name, description: req.body.description };
  if (req.file) data.icon = filePath(req.file, 'commerce-types'); // el icono es opcional al editar

  try {
    await CommerceType.updateOne({ _id: id }, data, { runValidators: true });
  } catch (err) {
    discardUpload(req);
    if (err.code === 11000) {
      req.flash('error', 'Ya existe un tipo de comercio con ese nombre');
      req.session.old = req.body;
      return res.redirect(`${BASE}/${id}/edit`);
    }
    throw err;
  }

  if (req.file) removePublicFile(type.icon); // el icono anterior se borra solo si todo se guardo bien
  req.flash('success', 'Tipo de comercio actualizado correctamente');
  res.redirect(BASE);
};

// POST /admin/commerce-types/:id/delete   (hard delete en cascada)
exports.remove = async (req, res) => {
  const type = await findOr404(req.params.id);
  try {
    const { commerces } = await deleteCommerceTypeCascade(type);
    req.flash(
      'success',
      commerces > 0
        ? `Tipo de comercio eliminado junto con ${commerces} comercio(s) y todo lo asociado`
        : 'Tipo de comercio eliminado'
    );
  } catch (err) {
    if (err.status && err.status < 500) req.flash('error', err.message); // p. ej. faltan modelos de Luis
    else throw err;
  }
  res.redirect(BASE);
};
