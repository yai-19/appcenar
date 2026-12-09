// Redondeo monetario a 2 decimales (igual en la web y en la API).
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// lines: [{ price, quantity }]   rate: porcentaje de ITBIS (18 = 18%)
//   subtotal = suma(price x quantity)   itbisAmount = subtotal x itbis / 100   total = subtotal + itbisAmount
const calculateTotals = (lines, rate) => {
  const subtotal = round2(lines.reduce((sum, l) => sum + round2(l.price * l.quantity), 0));
  const itbisAmount = round2((subtotal * rate) / 100);
  return { subtotal, itbis: rate, itbisAmount, total: round2(subtotal + itbisAmount) };
};

module.exports = { round2, calculateTotals };
