const mongoose = require('mongoose');

const SettingSchema = new mongoose.Schema({
  siteName: { type: String, default: 'ShopOn' },
  siteLogo: { type: String, default: '' },
  currency: { type: String, default: 'INR' },
  currencySymbol: { type: String, default: '₹' },
  taxRatePercentage: { type: Number, default: 18 }, // 18% GST standard
  defaultShippingFee: { type: Number, default: 50 },
  freeShippingThreshold: { type: Number, default: 999 },
  contactEmail: { type: String, default: 'support@shopon.com' },
  contactPhone: { type: String, default: '+91 98765 43210' },
  enableCOD: { type: Boolean, default: true },
  enableOnlineSandbox: { type: Boolean, default: true },
  announcementBanner: { type: String, default: 'Welcome to ShopOn Multi-Shop Marketplace! Discover top brands and local shops.' },
  heroBanners: [{
    title: { type: String, default: 'Festive Mega Sale' },
    subtitle: { type: String, default: 'Up to 50% Off across top independent stores' },
    imageUrl: { type: String, default: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1600' },
    link: { type: String, default: '/products' }
  }]
}, {
  timestamps: true
});

module.exports = mongoose.model('Setting', SettingSchema);

