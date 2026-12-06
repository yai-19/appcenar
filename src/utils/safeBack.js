// Vuelve a la pagina que envio el formulario (campo oculto "back"),
// pero solo si es una ruta interna de /client. Evita redirecciones a sitios externos.
module.exports = (req, fallback) => {
  const back = req.body && req.body.back;
  return typeof back === 'string' && /^\/client\/[\w\-/?=&%.]*$/.test(back) ? back : fallback;
};
