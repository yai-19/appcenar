const path = require('path');
const express = require('express');
const hbs = require('hbs');
const session = require('express-session');
const MongoStore = require('connect-mongo').default; // connect-mongo v6 exporta en .default
const flash = require('connect-flash');
const { sessionSecret, mongoUri } = require('./config/env');
require('./helpers/hbs');
const routes = require('./routes');

const app = express();

// Handlebars: views/layout.hbs es el layout base de todas las vistas
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));
hbs.registerPartials(path.join(__dirname, 'views', 'partials'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Sesión guardada en MongoDB
app.use(
  session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: mongoUri }),
    cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 2 },
  })
);
app.use(flash());

// Variables disponibles en TODAS las vistas
app.use((req, res, next) => {
  res.locals.sessionUser = req.session.user;
  res.locals.errorMessages = req.flash('error');
  res.locals.successMessages = req.flash('success');
  res.locals.old = req.session.old || {};
  delete req.session.old;
  next();
});

app.use('/', routes);

// 404 y errores
app.use((_req, res) =>
  res.status(404).render('error', { title: 'No encontrado', message: 'La página no existe' })
);
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).render('error', { title: 'Error', message: err.message || 'Error interno' });
});

module.exports = app;