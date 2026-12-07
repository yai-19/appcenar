const Commerce = require('../models/Commerce');
const Order = require('../models/Order');
const Role = require('../models/Role');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { ROLES } = require('../utils/constants');
const { ORDER_STATUSES } = require('../utils/orderStatus');

const getMyCommerce = async (userId) => {
  const commerce = await Commerce.findOne({ user: userId });
  if (!commerce) throw new AppError(404, 'Commerce profile not found');
  return commerce;
};

// PATCH /orders/:id/assign-delivery
const assignDelivery = async ({ orderId, userId }) => {
  const commerce = await getMyCommerce(userId);

  const order = await Order.findOne({ _id: orderId, commerce: commerce._id });
  if (!order) throw new AppError(404, 'Order not found');
  if (order.status !== ORDER_STATUSES.PENDING) throw new AppError(400, 'Only Pending orders can be assigned');

  const deliveryRole = await Role.findOne({ name: ROLES.DELIVERY });

  // Reclamo atomico: dos asignaciones simultaneas nunca reciben el mismo delivery
  const delivery = await User.findOneAndUpdate(
    { role: deliveryRole._id, isActive: true, isAvailable: true },
    { isAvailable: false },
    { sort: { createdAt: 1 }, returnDocument: 'after' }
  );
  if (!delivery) throw new AppError(409, 'No delivery available right now');

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: ORDER_STATUSES.PENDING },
    { status: ORDER_STATUSES.IN_PROGRESS, delivery: delivery._id },
    { returnDocument: 'after' }
  );
  if (!updated) {
    await User.updateOne({ _id: delivery._id }, { isAvailable: true });
    throw new AppError(400, 'The order is no longer Pending');
  }
  return updated;
};

// PATCH /orders/:id/complete
const completeOrder = async ({ orderId, userId }) => {
  const order = await Order.findOne({ _id: orderId, delivery: userId });
  if (!order) throw new AppError(404, 'Order not found');
  if (order.status !== ORDER_STATUSES.IN_PROGRESS) throw new AppError(400, 'Only InProgress orders can be completed');

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, delivery: userId, status: ORDER_STATUSES.IN_PROGRESS },
    { status: ORDER_STATUSES.COMPLETED },
    { returnDocument: 'after' }
  );
  if (!updated) throw new AppError(400, 'Only InProgress orders can be completed');

  await User.updateOne({ _id: userId }, { isAvailable: true });
  return updated;
};

module.exports = { getMyCommerce, assignDelivery, completeOrder };
