const fs = require('fs');
const path = require('path');
const CommerceType = require('../models/CommerceType');
const Commerce = require('../models/Commerce');
const User = require('../models/User');
const Role = require('../models/Role');
const Token = require('../models/Token');
const Order = require('../models/Order');
const Favorite = require('../models/Favorite');
const AppError = require('../utils/AppError');
const optionalModel = require('../utils/optionalModel');
const { ROLES } = require('../utils/constants');

const PUBLIC = path.join(__dirname, '..', '..', 'public');
const removePublicFile = (p) => p && fs.unlink(path.join(PUBLIC, p), () => {});

// Borrado definitivo de un tipo de comercio y todo lo que cuelga de el.
// NUNCA hace un borrado a medias: si el tipo tiene comercios y falta algun modelo de Luis
// (Product / Category), se bloquea ANTES de borrar nada.
//
// Orden pensado para poder reintentar: primero lo que depende, al final los comercios y el tipo.
// Si algo falla a mitad de camino, el tipo y sus comercios siguen existiendo y se puede volver a
// ejecutar (cada paso es idempotente). No se usa transaccion porque MongoDB local en Docker
// (instancia unica) no las soporta.
const deleteCommerceTypeCascade = async (type) => {
  const commerces = await Commerce.find({ commerceType: type._id }).select('_id user logo').lean();

  if (commerces.length === 0) {
    await CommerceType.deleteOne({ _id: type._id });
    removePublicFile(type.icon);
    return { commerces: 0 };
  }

  const Product = optionalModel('Product');
  const Category = optionalModel('Category');
  const missing = [!Product && 'Product', !Category && 'Category'].filter(Boolean);
  if (missing.length) {
    throw new AppError(
      409,
      `No se puede eliminar: este tipo tiene comercios y faltan los modelos ${missing.join(' y ')} para borrar todo lo asociado. No se eliminó nada.`
    );
  }

  const commerceIds = commerces.map((c) => c._id);
  const userIds = commerces.map((c) => c.user);
  const products = await Product.find({ commerce: { $in: commerceIds } }).select('image').lean();

  await Order.deleteMany({ commerce: { $in: commerceIds } });
  await Favorite.deleteMany({ commerce: { $in: commerceIds } });
  await Product.deleteMany({ commerce: { $in: commerceIds } });
  await Category.deleteMany({ commerce: { $in: commerceIds } });

  // La cuenta de un comercio no tiene sentido sin su comercio: se borra junto con sus tokens.
  // Solo usuarios con rol Commerce, y nunca el admin por defecto.
  const role = await Role.findOne({ name: ROLES.COMMERCE });
  if (role) {
    await Token.deleteMany({ user: { $in: userIds } });
    await User.deleteMany({ _id: { $in: userIds }, role: role._id, isDefault: { $ne: true } });
  }

  await Commerce.deleteMany({ _id: { $in: commerceIds } });
  await CommerceType.deleteOne({ _id: type._id });

  // Archivos: solo despues de que la base de datos quedo limpia
  removePublicFile(type.icon);
  commerces.forEach((c) => removePublicFile(c.logo));
  products.forEach((p) => removePublicFile(p.image));

  return { commerces: commerces.length };
};

module.exports = { deleteCommerceTypeCascade };
