const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true }, slug: { type: String, required: true, unique: true, lowercase: true },
  description: { type: String, required: true }, price: { type: Number, required: true, min: 0 }, category: { type: String, required: true },
  image: { type: String, default: 'linen' }, stock: { type: Number, default: 10, min: 0 }, featured: { type: Boolean, default: false }
}, { timestamps: true });
module.exports = mongoose.models.Product || mongoose.model('Product', schema);
