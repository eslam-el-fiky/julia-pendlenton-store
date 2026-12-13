const Product = require('../models/Product');
const sampleProducts = [
  { name: 'Soft Linen Shirt', slug: 'soft-linen-shirt', description: 'An easy, airy layer made for slow mornings and long afternoons.', price: 48, category: 'Clothing', image: 'linen', stock: 12, featured: true },
  { name: 'Everyday Canvas Tote', slug: 'everyday-canvas-tote', description: 'A sturdy carry-all for market finds, books, and daily essentials.', price: 32, category: 'Accessories', image: 'canvas', stock: 18, featured: true },
  { name: 'Ceramic Pour-Over Set', slug: 'ceramic-pour-over-set', description: 'A hand-finished coffee dripper and matching cup in warm stoneware.', price: 54, category: 'Home', image: 'ceramic', stock: 8, featured: true },
  { name: 'Weekend Candle', slug: 'weekend-candle', description: 'A gentle cedar and citrus scent poured into reusable glass.', price: 26, category: 'Home', image: 'candle', stock: 20 },
  { name: 'Ribbed Cotton Socks', slug: 'ribbed-cotton-socks', description: 'Soft, breathable everyday socks with a comfortable ribbed cuff.', price: 16, category: 'Clothing', image: 'cotton', stock: 25 },
  { name: 'Pocket Journal', slug: 'pocket-journal', description: 'A compact recycled-paper journal for lists, sketches, and small plans.', price: 18, category: 'Stationery', image: 'journal', stock: 15 }
];
async function seedProducts() {
  await Product.bulkWrite(sampleProducts.map(product => ({ updateOne: { filter: { slug: product.slug }, update: { $setOnInsert: product }, upsert: true } })));
}
module.exports = { sampleProducts, seedProducts };
