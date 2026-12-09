const Address = require('../models/Address');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const { calculateTotals, round2 } = require('../utils/money');
const { ORDER_STATUSES } = require('../utils/orderStatus');
const { getActiveProductsByIds, getItbisRate } = require('./catalog.service');
const { findActiveCommerce } = require('./commerce.service');

// Crea el pedido de un cliente. Todo se valida y se calcula aqui con datos de la base de datos:
// nunca se confia en precios ni totales que vengan del navegador.
//   items: [{ productId, quantity }]
const createOrder = async ({ clientId, addressId, items }) => {
  if (!Array.isArray(items) || items.length === 0) throw new AppError(400, 'El pedido debe tener al menos un producto');

  // Un mismo producto repetido se junta en una sola linea
  const quantities = new Map();
  for (const it of items) {
    const qty = Number(it.quantity);
    if (!Number.isInteger(qty) || qty <= 0) throw new AppError(400, 'La cantidad debe ser un entero mayor que 0');
    quantities.set(String(it.productId), (quantities.get(String(it.productId)) || 0) + qty);
  }

  const address = await Address.findOne({ _id: addressId, client: clientId }).lean(); // solo direcciones propias
  if (!address) throw new AppError(404, 'La dirección no existe');

  const ids = [...quantities.keys()];
  const products = await getActiveProductsByIds(ids);
  if (products.length !== ids.length) throw new AppError(400, 'Uno o más productos no existen o no están disponibles');

  const commerceIds = new Set(products.map((p) => String(p.commerce)));
  if (commerceIds.size > 1) throw new AppError(400, 'Todos los productos deben ser del mismo comercio');

  const commerce = await findActiveCommerce([...commerceIds][0]);
  if (!commerce) throw new AppError(400, 'El comercio no está disponible');

  const lines = products.map((p) => {
    const quantity = quantities.get(String(p._id));
    const price = round2(p.price); // precio historico: queda guardado en el pedido
    return { product: p._id, name: p.name, image: p.image, price, quantity, lineTotal: round2(price * quantity) };
  });

  const rate = await getItbisRate(); // ITBIS vigente en este momento
  const totals = calculateTotals(lines, rate);

  return Order.create({
    client: clientId,
    commerce: commerce._id,
    address: address._id,
    addressSnapshot: {
      label: address.label,
      street: address.street,
      sector: address.sector,
      city: address.city,
      reference: address.reference,
    },
    items: lines,
    ...totals,
    status: ORDER_STATUSES.PENDING,
  });
};

module.exports = { createOrder };
