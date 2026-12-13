const mongoose = require('mongoose');
const MongoStore = require('connect-mongo');
const { createApp } = require('../app');
const { seedProducts } = require('../services/seedProducts');

let initialized;

async function initialize() {
  const mongoUri = process.env.MONGODB_URI || process.env.mongodb_url || process.env.MONGODB_URL;
  if (!mongoUri) throw new Error('MONGODB_URI is not configured');
  await mongoose.connect(mongoUri);
  await seedProducts();
  const sessionStore = MongoStore.create({ mongoUrl: mongoUri, collectionName: 'sessions' });
  return createApp({ sessionStore });
}

module.exports = async function handler(request, response) {
  try {
    initialized ||= initialize();
    const app = await initialized;
    return app(request, response);
  } catch (error) {
    console.error('Julia serverless initialization failed:', error.name || 'UnknownError');
    return response.status(503).json({ status: 'error', reason: 'Application could not initialize' });
  }
};
