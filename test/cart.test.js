const test = require('node:test');
const assert = require('node:assert/strict');
const { addItem, cleanCart, setQuantity, summarizeCart } = require('../services/cart');
const a = 'aaaaaaaaaaaaaaaaaaaaaaaa', b = 'bbbbbbbbbbbbbbbbbbbbbbbb';
test('adds items immutably and caps quantities', () => {
  const cart = { [a]: 2 };
  assert.deepEqual(addItem(cart, a, 3), { [a]: 5 });
  assert.deepEqual(addItem(cart, b, 400), { [a]: 2, [b]: 99 });
  assert.deepEqual(cart, { [a]: 2 });
});
test('removes zero quantities and discards malformed cart entries', () => {
  assert.deepEqual(setQuantity({ [a]: 2, invalid: 3 }, a, 0), {});
  assert.deepEqual(cleanCart({ [a]: 1.5, [b]: -2, invalid: 1, [a.toUpperCase()]: '4' }), { [a]: 4 });
});
test('summarizes matching products, quantities and totals', () => {
  const products = [{ _id: a, price: 4.5 }, { _id: b, price: 10 }];
  assert.deepEqual(summarizeCart({ [a]: 2, [b]: 3, ['c'.repeat(24)]: 8 }, products), { items: [{ product: products[0], quantity: 2, lineTotal: 9 }, { product: products[1], quantity: 3, lineTotal: 30 }], count: 5, total: 39 });
});
