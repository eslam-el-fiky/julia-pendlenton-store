const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { addItem, cleanCart, setQuantity, summarizeCart } = require('../services/cart');
const safeReturn = value => value === '/shop' || (typeof value === 'string' && /^\/products\/[a-z0-9-]+$/.test(value)) ? value : '/shop';
function createStoreRouter({ products = Product, orders = Order } = {}) {
  const router = express.Router();
  router.get('/', (req, res) => res.redirect('/shop'));
  router.get('/shop', async (req, res, next) => {
    try {
      const filter = {};
      if (req.query.category) filter.category = String(req.query.category).slice(0, 40);
      if (req.query.q) {
        const escaped = String(req.query.q).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.$or = [{ name: new RegExp(escaped, 'i') }, { description: new RegExp(escaped, 'i') }];
      }
      const [catalog, categories] = await Promise.all([products.find(filter).sort({ featured: -1, name: 1 }).lean(), products.distinct('category')]);
      res.render('shop', { title: 'Shop', products: catalog, categories, selectedCategory: filter.category || '', search: req.query.q || '' });
    } catch (error) { next(error); }
  });
  router.get('/products/:slug', async (req, res, next) => {
    try {
      const product = await products.findOne({ slug: req.params.slug }).lean();
      if (!product) return res.status(404).render('not-found', { title: 'Product not found' });
      res.render('product', { title: product.name, product });
    } catch (error) { next(error); }
  });
  router.post('/cart/add/:id', async (req, res, next) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) return res.redirect('/shop?notice=That+item+is+not+available');
      const product = await products.findById(req.params.id).lean();
      if (!product || product.stock < 1) return res.redirect('/shop?notice=That+item+is+not+available');
      req.session.cart = addItem(req.session.cart, String(product._id));
      res.redirect(safeReturn(req.body.returnTo));
    } catch (error) { next(error); }
  });
  router.get('/cart', async (req, res, next) => {
    try {
      const cart = cleanCart(req.session.cart);
      const catalog = await products.find({ _id: { $in: Object.keys(cart) } }).lean();
      const summary = summarizeCart(cart, catalog);
      req.session.cart = Object.fromEntries(summary.items.map(({ product, quantity }) => [String(product._id), quantity]));
      res.render('cart', { title: 'Your cart', ...summary });
    } catch (error) { next(error); }
  });
  router.post('/cart/update/:id', (req, res) => {
    req.session.cart = setQuantity(req.session.cart, req.params.id, req.body.quantity);
    res.redirect('/cart');
  });
  router.post('/cart/remove/:id', (req, res) => {
    req.session.cart = setQuantity(req.session.cart, req.params.id, 0);
    res.redirect('/cart');
  });
  router.get('/checkout', async (req, res, next) => {
    try {
      const cart = cleanCart(req.session.cart);
      const catalog = await products.find({ _id: { $in: Object.keys(cart) } }).lean();
      const summary = summarizeCart(cart, catalog);
      if (!summary.items.length) return res.redirect('/cart?notice=Your+cart+is+empty');
      res.render('checkout', { title: 'Checkout', ...summary, form: {}, error: '' });
    } catch (error) { next(error); }
  });
  router.post('/checkout', async (req, res, next) => {
    try {
      const form = {
        name: String(req.body.name || '').trim().slice(0, 100), email: String(req.body.email || '').trim().slice(0, 160),
        phone: String(req.body.phone || '').trim().slice(0, 40), address: String(req.body.address || '').trim().slice(0, 300)
      };
      const cart = cleanCart(req.session.cart);
      const catalog = await products.find({ _id: { $in: Object.keys(cart) } }).lean();
      const summary = summarizeCart(cart, catalog);
      const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
      const unavailable = summary.items.some(({ product, quantity }) => quantity > product.stock);
      const error = !form.name || !validEmail || !form.phone || !form.address
        ? 'Please provide your name, a valid email, phone number, and delivery address.'
        : !summary.items.length ? 'Your cart is empty or no longer available.'
        : unavailable ? 'One or more items no longer have enough stock. Please update your cart.' : '';
      if (error) return res.status(400).render('checkout', { title: 'Checkout', ...summary, form, error });
      const trackingCode = crypto.randomBytes(8).toString('hex').toUpperCase();
      const order = await orders.create({ trackingCode, customer: form,
        items: summary.items.map(({ product, quantity }) => ({ productId: product._id, name: product.name, price: product.price, quantity })),
        total: summary.total, paymentMethod: 'Cash on delivery', status: 'Order received' });
      req.session.cart = {};
      res.redirect(`/orders/${order.trackingCode}`);
    } catch (error) { next(error); }
  });
  router.get('/orders/:trackingCode', async (req, res, next) => {
    try {
      const order = await orders.findOne({ trackingCode: String(req.params.trackingCode).toUpperCase() }).lean();
      if (!order) return res.status(404).render('not-found', { title: 'Order not found' });
      res.render('order', { title: 'Order confirmed', order });
    } catch (error) { next(error); }
  });
  return router;
}
module.exports = { createStoreRouter };
