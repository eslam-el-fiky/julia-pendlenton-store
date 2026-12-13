const test = require('node:test');
const assert = require('node:assert/strict');
const session = require('express-session');
const { createApp } = require('../app');

const product = { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', name: 'Demo Mug', slug: 'demo-mug', description: 'A sample mug.', price: 12.5, category: 'Home', image: 'ceramic', stock: 3, featured: true };
function makeModels(stock = 3) {
  const catalog = [{ ...product, stock }];
  const savedOrders = [];
  const products = {
    find(filter) {
      let rows = catalog.filter(item => !filter._id || filter._id.$in.includes(item._id));
      if (filter.category) rows = rows.filter(item => item.category === filter.category);
      if (filter.$or) rows = rows.filter(item => filter.$or.some(condition => Object.values(condition)[0].test(item.name)));
      return { sort() { return this; }, lean: async () => rows };
    },
    distinct: async () => ['Home'],
    findById: id => ({ lean: async () => catalog.find(item => item._id === id) || null }),
    findOne: query => ({ lean: async () => catalog.find(item => item.slug === query.slug) || null })
  };
  const orders = {
    create: async data => { const order = { ...data }; savedOrders.push(order); return order; },
    findOne: query => ({ lean: async () => savedOrders.find(item => item.trackingCode === query.trackingCode) || null })
  };
  return { products, orders, savedOrders };
}
async function withStore(models, run) {
  process.env.SESSION_SECRET = 'test-only-session-secret';
  const server = createApp({ sessionStore: new session.MemoryStore(), products: models.products, orders: models.orders }).listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  try { await run(`http://127.0.0.1:${server.address().port}`); }
  finally { await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
}
async function post(url, fields, cookie) {
  const response = await fetch(url, { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded', ...(cookie ? { cookie } : {}) }, body: new URLSearchParams(fields) });
  return { response, cookie: response.headers.get('set-cookie')?.split(';')[0] || cookie };
}

test('adds a product to the session cart, checks out, and tracks the demo order', async () => {
  const models = makeModels();
  await withStore(models, async base => {
    const added = await post(`${base}/cart/add/${product._id}`, { returnTo: '/shop' });
    assert.equal(added.response.status, 302);
    const cart = await fetch(`${base}/cart`, { headers: { cookie: added.cookie } });
    assert.equal(cart.status, 200);
    assert.match(await cart.text(), /Demo Mug/);
    const checkout = await post(`${base}/checkout`, { name: 'Test Customer', email: 'demo@example.test', phone: '555-0100', address: '1 Sample Street' }, added.cookie);
    assert.equal(checkout.response.status, 302);
    assert.match(checkout.response.headers.get('location'), /^\/orders\/[A-F0-9]{16}$/);
    const confirmation = await fetch(new URL(checkout.response.headers.get('location'), base), { headers: { cookie: checkout.cookie } });
    assert.equal(confirmation.status, 200);
    assert.match(await confirmation.text(), /No payment was taken/);
    assert.equal(models.savedOrders[0].total, 12.5);
    assert.equal(models.savedOrders[0].paymentMethod, 'Cash on delivery');
  });
});

test('rejects checkout quantities above the displayed stock', async () => {
  const models = makeModels(1);
  await withStore(models, async base => {
    const added = await post(`${base}/cart/add/${product._id}`, { returnTo: '/shop' });
    const updated = await post(`${base}/cart/update/${product._id}`, { quantity: '2' }, added.cookie);
    const rejected = await post(`${base}/checkout`, { name: 'Test Customer', email: 'demo@example.test', phone: '555-0100', address: '1 Sample Street' }, updated.cookie);
    assert.equal(rejected.response.status, 400);
    assert.match(await rejected.response.text(), /no longer have enough stock/i);
    assert.equal(models.savedOrders.length, 0);
  });
});
