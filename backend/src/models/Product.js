const mongoose = require('mongoose');

const VariantSchema = new mongoose.Schema({
  sku: { type: String, required: true },
  attributeValues: [{
    name: { type: String, required: true },  // e.g. "Size", "Color", "Storage"
    value: { type: String, required: true }  // e.g. "Medium", "Black", "256 GB"
  }],
  price: { type: Number, required: true },
  discountPrice: { type: Number, default: 0 },
  stock: { type: Number, required: true, default: 0 },
  image: { type: String, default: '' },
  isActive: { type: Boolean, default: true }
}, { _id: true });

const ProductSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: true
  },
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, lowercase: true, trim: true },
  description: { type: String, required: true },
  categories: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  }],
  brand: { type: String, default: '' },
  tags: [{ type: String, trim: true }],
  sku: { type: String, required: true, trim: true },
  basePrice: { type: Number, required: true },
  discountPrice: { type: Number, default: 0 },
  images: [{ type: String }],
  weight: { type: String, default: '' },
  dimensions: { type: String, default: '' },
  isFeatured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  hasVariants: { type: Boolean, default: false },
  attributes: [{
    name: { type: String, required: true },
    values: [{ type: String, required: true }]
  }],
  variants: [VariantSchema],
  totalStock: { type: Number, default: 0 },
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 }
}, {
  timestamps: true
});

// Auto-calculate totalStock before saving
ProductSchema.pre('save', function () {
  if (this.hasVariants && this.variants && this.variants.length > 0) {
    this.totalStock = this.variants.reduce((acc, v) => acc + (v.stock || 0), 0);
  }
});

ProductSchema.index({ shopId: 1, sku: 1 }, { unique: true });
ProductSchema.index({ name: 'text', description: 'text', brand: 'text', tags: 'text' });

module.exports = mongoose.model('Product', ProductSchema);
