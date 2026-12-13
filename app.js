const express = require('express');
const session = require('express-session');
const path = require('path');
const { createStoreRouter } = require('./routes/store');

function createApp({ sessionStore, products, orders } = {}) {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'view'));
  if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use(express.urlencoded({ extended: false, limit: '20kb' }));
  app.use(express.static(path.join(__dirname, 'public')));
  app.use(session({ name: 'julia.sid', secret: process.env.SESSION_SECRET, store: sessionStore, resave: false, saveUninitialized: false, cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 604800000 } }));
  app.use((req, res, next) => {
    res.locals.cartCount = Object.values(req.session.cart || {}).reduce((sum, qty) => sum + qty, 0);
    res.locals.notice = req.query.notice || '';
    next();
  });
  app.use('/', createStoreRouter({ products, orders }));
  app.use((req, res) => res.status(404).render('not-found', { title: 'Page not found' }));
  app.use((err, req, res, next) => {
    console.error(err);
    if (res.headersSent) return next(err);
    res.status(500).render('error', { title: 'Something went wrong' });
  });
  return app;
}

async function start() {
  const { MONGODB_URI, SESSION_SECRET } = process.env;
  const port = Number(process.env.PORT || 3000);
  if (!MONGODB_URI) throw new Error('MONGODB_URI is required.');
  if (!SESSION_SECRET || !SESSION_SECRET.trim()) throw new Error('SESSION_SECRET is required.');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a valid TCP port.');
  const mongoose = require('mongoose');
  const MongoStore = require('connect-mongo');
  const { seedProducts } = require('./services/seedProducts');
  await mongoose.connect(MONGODB_URI);
  await seedProducts();
  const sessionStore = MongoStore.create({ mongoUrl: MONGODB_URI, collectionName: 'sessions' });
  const server = createApp({ sessionStore }).listen(port, () => console.log(`Julia Pendlenton Store listening on port ${port}`));
  const shutdown = () => server.close(async () => { await mongoose.disconnect(); process.exit(0); });
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

if (require.main === module) start().catch(error => { console.error(`Store startup failed: ${error.message}`); process.exitCode = 1; });
module.exports = { createApp, start };
