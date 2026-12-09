// Cabeceras de seguridad básicas para todas las respuestas
// (incluidas las imágenes de /uploads, para que el navegador nunca las interprete como HTML).
const securityHeaders = (req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff', // respeta el tipo de archivo declarado
    'X-Frame-Options': 'SAMEORIGIN', // nadie puede meter la app en un iframe de otro sitio
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=15552000'); // solo HTTPS
  next();
};

module.exports = securityHeaders;
