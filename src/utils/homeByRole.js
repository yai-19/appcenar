const HOMES = {
  Client: '/client/home',
  Commerce: '/commerce/home',
  Delivery: '/delivery/home',
  Admin: '/admin/home',
};

module.exports = (role) => HOMES[role] || '/auth/login';