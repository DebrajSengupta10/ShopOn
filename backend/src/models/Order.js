const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  customerName: { type: String, required: true },
  customerEmail: { type: String, required: true },
  customerPhone: { type: String, required: true },
  shippingAddress: {
    label: { type: String, default: 'Shipping Address' },
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, default: 'India' },
    phone: { type: String, required: true }
  },
  subOrders: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SubOrder'
  }],
  totalAmount: { type: Number, required: true }, // Items subtotal
  discountAmount: { type: Number, default: 0 },
  taxAmount: { type: Number, default: 0 },
  shippingFee: { type: Number, default: 0 },
  grandTotal: { type: Number, required: true },
  couponApplied: {
    code: { type: String, default: null },
    discountValue: { type: Number, default: 0 }
  },
  paymentMethod: {
    type: String,
    enum: ['cod', 'card', 'online_sandbox'],
    default: 'online_sandbox'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentDetails: {
    transactionId: { type: String, default: '' },
    provider: { type: String, default: 'shopon_sandbox' },
    paidAt: { type: Date }
  },
  overallStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'cancelled'],
    default: 'pending'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Order', OrderSchema);

