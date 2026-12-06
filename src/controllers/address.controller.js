const mongoose = require('mongoose');
const Address = require('../models/Address');
const AppError = require('../utils/AppError');

const BASE = '/client/addresses';
const FIELDS = ['label', 'street', 'sector', 'city', 'reference'];
const pick = (body) => Object.fromEntries(FIELDS.map((f) => [f, body[f]]));

// Solo direcciones del cliente que inicio sesion (el dueño sale de la sesion, nunca del formulario)
const findOwn = async (req) => {
  const { id } = req.params;
  const address = mongoose.isValidObjectId(id) ? await Address.findOne({ _id: id, client: req.session.user.id }).lean() : null;
  if (!address) throw new AppError(404, 'La dirección no existe');
  return address;
};

// GET /client/addresses
exports.index = async (req, res) => {
  const addresses = await Address.find({ client: req.session.user.id }).sort({ createdAt: -1 }).lean();
  res.render('client/addresses/index', { title: 'Mis direcciones', addresses });
};

// GET /client/addresses/new
exports.newForm = (req, res) =>
  res.render('client/addresses/form', { title: 'Nueva dirección', isEdit: false, action: BASE, next: req.query.next });

// POST /client/addresses
exports.create = async (req, res) => {
  await Address.create({ ...pick(req.body), client: req.session.user.id });
  req.flash('success', 'Dirección creada correctamente');
  res.redirect(req.body.next === 'checkout' ? '/client/checkout' : BASE);
};

// GET /client/addresses/:id/edit
exports.editForm = async (req, res) => {
  const address = await findOwn(req);
  res.render('client/addresses/form', { title: 'Editar dirección', isEdit: true, action: `${BASE}/${address._id}`, address });
};

// POST /client/addresses/:id
exports.update = async (req, res) => {
  const address = await findOwn(req);
  await Address.updateOne({ _id: address._id }, pick(req.body), { runValidators: true });
  req.flash('success', 'Dirección actualizada correctamente');
  res.redirect(BASE);
};

// POST /client/addresses/:id/delete
exports.remove = async (req, res) => {
  const address = await findOwn(req);
  await Address.deleteOne({ _id: address._id });
  req.flash('success', 'Dirección eliminada correctamente');
  res.redirect(BASE);
};
