const hbs = require('hbs');

hbs.registerHelper('eq', (a, b) => a === b);
hbs.registerHelper('formatMoney', (n) =>
  `RD$ ${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
);
hbs.registerHelper('formatDate', (d) =>
  d ? new Date(d).toLocaleString('es-DO', { dateStyle: 'medium', timeStyle: 'short' }) : ''
);