// Limita los intentos por IP dentro de una ventana de tiempo, para frenar ataques de
// fuerza bruta (adivinar contraseñas) y el abuso de los formularios de registro y recuperación.
// Se guarda en memoria: suficiente porque el servicio corre con una sola réplica.
//
// Opciones:
//   windowMs  -> duración de la ventana en milisegundos
//   max       -> intentos permitidos por IP dentro de la ventana
//   onLimit   -> (req, res) => respuesta cuando se pasa del límite
//   isSuccess -> (req, res) => true si la petición salió bien; esas no cuentan
//                (así solo cuentan los logins fallidos y nadie legítimo queda bloqueado)
const createRateLimit = ({ windowMs, max, onLimit, isSuccess }) => {
  const hits = new Map();

  // Limpia las IPs cuya ventana ya venció
  setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of hits) if (entry.reset <= now) hits.delete(ip);
  }, windowMs).unref();

  return (req, res, next) => {
    const now = Date.now();
    let entry = hits.get(req.ip);
    if (!entry || entry.reset <= now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(req.ip, entry);
    }

    if (entry.count >= max) {
      res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)));
      return onLimit(req, res);
    }

    entry.count += 1;
    if (isSuccess) {
      res.on('finish', () => {
        if (isSuccess(req, res)) entry.count = Math.max(0, entry.count - 1);
      });
    }
    next();
  };
};

module.exports = createRateLimit;
