// Uso: throw new AppError(404, 'Token no encontrado');
class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = AppError;