const MAX_QUANTITY = 99;
function cleanCart(cart) {
  const result = {};
  if (!cart || typeof cart !== 'object' || Array.isArray(cart)) return result;
  for (const [id, raw] of Object.entries(cart)) {
    const qty = Number(raw);
    if (/^[a-f\d]{24}$/i.test(id) && Number.isInteger(qty) && qty > 0) result[id.toLowerCase()] = Math.min(qty, MAX_QUANTITY);
  }
  return result;
}
function setQuantity(cart, id, quantity) {
  const next = cleanCart(cart), qty = Number(quantity);
  if (!/^[a-f\d]{24}$/i.test(id) || !Number.isInteger(qty) || qty < 0) return next;
  if (qty === 0) delete next[id.toLowerCase()]; else next[id.toLowerCase()] = Math.min(qty, MAX_QUANTITY);
  return next;
}
function addItem(cart, id, quantity = 1) {
  const next = cleanCart(cart), qty = Number(quantity);
  if (!/^[a-f\d]{24}$/i.test(id) || !Number.isInteger(qty) || qty < 1) return next;
  const key = id.toLowerCase();
  next[key] = Math.min((next[key] || 0) + qty, MAX_QUANTITY);
  return next;
}
function summarizeCart(cart, products) {
  const quantities = cleanCart(cart), byId = new Map(products.map(product => [String(product._id), product]));
  const items = Object.entries(quantities).flatMap(([id, quantity]) => {
    const product = byId.get(id);
    return product ? [{ product, quantity, lineTotal: product.price * quantity }] : [];
  });
  return { items, count: items.reduce((sum, item) => sum + item.quantity, 0), total: items.reduce((sum, item) => sum + item.lineTotal, 0) };
}
module.exports = { addItem, cleanCart, setQuantity, summarizeCart, MAX_QUANTITY };
