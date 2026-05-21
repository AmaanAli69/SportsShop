const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  orderItems: [
    {
      name:    { type: String, required: true },
      qty:     { type: Number, required: true },
      image:   { type: String },
      price:   { type: Number, required: true },
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    },
  ],
  shippingAddress: {
    fullName:   { type: String },
    address:    { type: String },
    city:       { type: String },
    postalCode: { type: String },
    country:    { type: String },
    phone:      { type: String },
  },
  paymentMethod: { type: String },
  paymentResult: {
    id:            { type: String },
    status:        { type: String },
    update_time:   { type: String },
    email_address: { type: String },
  },
  itemsPrice:    { type: Number, required: true },
  taxPrice:      { type: Number, required: true },
  shippingPrice: { type: Number, required: true },
  totalPrice:    { type: Number, required: true },
  status: {
    type: String,
    enum: ['unpaid', 'paid', 'processing', 'shipped', 'delivered'],
    default: 'unpaid',
  },
  isPaid:        { type: Boolean, default: false },
  paidAt:        { type: Date },
  isDelivered:   { type: Boolean, default: false },
  deliveredAt:   { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
