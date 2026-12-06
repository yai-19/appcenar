// Estados del pedido. Perla crea 'Pending'; Luis hace Pending -> InProgress -> Completed.
const ORDER_STATUSES = Object.freeze({
  PENDING: 'Pending',
  IN_PROGRESS: 'InProgress',
  COMPLETED: 'Completed',
});

const STATUS_INFO = {
  Pending: { label: 'Pendiente', badge: 'bg-warning text-dark' },
  InProgress: { label: 'En proceso', badge: 'bg-primary' },
  Completed: { label: 'Completado', badge: 'bg-success' },
};

const statusInfo = (status) => STATUS_INFO[status] || { label: status, badge: 'bg-secondary' };

module.exports = { ORDER_STATUSES, statusInfo };
