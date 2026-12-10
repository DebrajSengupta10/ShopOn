const mongoose = require('mongoose');

const ShopSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, default: '' },
  logo: { type: String, default: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400' },
  banner: { type: String, default: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200' },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  email: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  address: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'active', 'rejected', 'inactive'],
    default: 'active'
  },
  isVisible: { type: Boolean, default: true },
  shippingSettings: {
    flatRate: { type: Number, default: 40 },
    freeShippingThreshold: { type: Number, default: 999 }
  },
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  totalSales: { type: Number, default: 0 }
}, {
  timestamps: true
});

module.exports = mongoose.model('Shop', ShopSchema);

