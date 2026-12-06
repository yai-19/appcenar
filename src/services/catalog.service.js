// TODO lo que lee modelos de LUIS (Product, Category, Configuration) esta aqui, en un solo archivo.
// Si Luis usa otros nombres de campo, solo se cambian en este archivo.
//   Product:       { commerce (Commerce _id), category (Category _id), name, description, price, image, isActive? }
//   Category:      { commerce (Commerce _id), name, description }
//   Configuration: { key, value }   (key del ITBIS: "itbis", sin importar mayusculas)
const AppError = require('../utils/AppError');
const optionalModel = require('../utils/optionalModel');

const requireModel = (name) => {
  const m = optionalModel(name);
  if (!m) throw new AppError(503, `El módulo "${name}" todavía no está disponible (lo implementa Luis)`);
  return m;
};

// Productos activos (si Luis no usa isActive, todos cuentan como activos)
const getActiveProductsByIds = (ids) =>
  requireModel('Product')
    .find({ _id: { $in: ids }, isActive: { $ne: false } })
    .lean();

// Productos activos del comercio agrupados por categoria (solo categorias con productos)
const getCatalog = async (commerceId) => {
  const Product = requireModel('Product');
  const Category = requireModel('Category');
  const [categories, products] = await Promise.all([
    Category.find({ commerce: commerceId }).sort({ name: 1 }).lean(),
    Product.find({ commerce: commerceId, isActive: { $ne: false } }).sort({ name: 1 }).lean(),
  ]);

  const groups = new Map(categories.map((c) => [String(c._id), { id: String(c._id), name: c.name, description: c.description, products: [] }]));
  const loose = { id: null, name: 'Sin categoría', description: '', products: [] };

  for (const p of products) {
    const item = { id: String(p._id), name: p.name, description: p.description, price: p.price, image: p.image };
    const group = groups.get(String(p.category || p.categoryId));
    (group || loose).products.push(item);
  }
  return [...groups.values(), loose].filter((g) => g.products.length > 0);
};

// ITBIS vigente (porcentaje). Nunca va fijo en el codigo.
const getItbisRate = async () => {
  const Configuration = requireModel('Configuration');
  const doc = await Configuration.findOne({ key: { $regex: /^itbis$/i } }).lean();
  const rate = doc ? Number(doc.value) : NaN;
  if (!Number.isFinite(rate) || rate < 0) throw new AppError(503, 'El ITBIS no está configurado');
  return rate;
};

module.exports = { getActiveProductsByIds, getCatalog, getItbisRate };
