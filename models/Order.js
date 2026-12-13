const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  trackingCode: { type: String, required: true, unique: true, index: true },
  customer: { name: { type: String, required: true }, email: { type: String, required: true }, phone: { type: String, required: true }, address: { type: String, required: true } },
  items: [{ productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' }, name: { type: String, required: true }, price: { type: Number, required: true }, quantity: { type: Number, required: true, min: 1 } }],
  total: { type: Number, required: true, min: 0 }, paymentMethod: { type: String, default: 'Cash on delivery' }, status: { type: String, default: 'Order received' }
}, { timestamps: true });
module.exports = mongoose.models.Order || mongoose.model('Order', schema);
