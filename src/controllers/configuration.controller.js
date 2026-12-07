const Configuration = require('../models/Configuration');

const findItbis = () => Configuration.findOne({ key: { $regex: /^itbis$/i } }).lean();

// GET /admin/configuration
exports.index = async (_req, res) => {
  const doc = await findItbis();
  res.render('admin/configuration/index', { title: 'Configuración', itbis: doc ? doc.value : null });
};

// GET /admin/configuration/edit
exports.editForm = async (_req, res) => {
  const doc = await findItbis();
  res.render('admin/configuration/form', { title: 'Editar configuración', itbis: doc ? doc.value : '' });
};

// POST /admin/configuration
exports.update = async (req, res) => {
  await Configuration.findOneAndUpdate(
    { key: 'ITBIS' },
    { value: String(Number(req.body.itbis)) },
    { upsert: true, returnDocument: 'after' }
  );
  req.flash('success', 'Configuración actualizada correctamente');
  res.redirect('/admin/configuration');
};
