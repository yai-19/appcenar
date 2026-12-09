const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const ROOT = path.join(__dirname, '..', '..', 'public', 'uploads');
// La extensión se decide por el tipo de imagen, nunca por el nombre que manda el usuario
// (así nadie puede subir un .html disfrazado de imagen).
const EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

const multerFor = (folder) => {
  const dest = path.join(ROOT, folder);
  fs.mkdirSync(dest, { recursive: true });
  return multer({
    storage: multer.diskStorage({
      destination: dest,
      filename: (_req, file, cb) =>
        cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${EXTENSIONS[file.mimetype] || '.img'}`),
    }),
    limits: { fileSize: MAX_SIZE },
    fileFilter: (_req, file, cb) =>
      ALLOWED.includes(file.mimetype)
        ? cb(null, true)
        : cb(new Error('Solo se permiten imágenes (jpg, png, webp, gif)')),
  });
};

// Uso en una ruta (va ANTES de las reglas de validación, porque Multer es quien llena req.body):
//   router.post('/register', uploadSingle('profiles', 'profileImage'), reglas, validate, controlador)
// El archivo queda en req.file. Para guardarlo en la base de datos usa filePath(req.file, 'profiles')
const uploadSingle = (folder, field) => {
  const mw = multerFor(folder).single(field);
  return (req, res, next) =>
    mw(req, res, (err) => {
      if (!err) return next();
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'La imagen no puede pesar más de 5 MB' : err.message;
      req.flash('error', msg);
      res.redirect(req.get('Referer') || '/');
    });
};

const filePath = (file, folder) => (file ? `/uploads/${folder}/${file.filename}` : undefined);

module.exports = { uploadSingle, filePath };