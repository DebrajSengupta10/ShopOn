import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Package,
  Layers,
  Plus,
  Trash2,
  Sparkles,
  Save,
  ArrowLeft,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import api from '../../api/axios';

const ShopAdminProductForm = () => {
  const { id } = useParams();
  const isEditing = !!id;
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Main Product Fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [brand, setBrand] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [sku, setSku] = useState('');
  const [basePrice, setBasePrice] = useState(0);
  const [discountPrice, setDiscountPrice] = useState(0);
  const [imagesInput, setImagesInput] = useState('');
  const [weight, setWeight] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [hasVariants, setHasVariants] = useState(false);
  const [totalStock, setTotalStock] = useState(10);

  // Variant Matrix Attributes: [{ name: "Size", values: ["S", "M", "L"] }]
  const [attributes, setAttributes] = useState([
    { name: 'Size', valuesString: 'Small, Medium, Large' },
    { name: 'Color', valuesString: 'Black, White' }
  ]);

  // Generated / Configured Variants: [{ sku, attributeValues: [{ name, value }], price, discountPrice, stock, image, isActive }]
  const [variants, setVariants] = useState([]);

  useEffect(() => {
    const initData = async () => {
      try {
        setLoading(true);
        const catRes = await api.get('/categories/admin/all');
        if (catRes.data.success) {
          setCategories(catRes.data.categories);
        }

        if (isEditing) {
          const prodRes = await api.get(`/products/${id}`);
          if (prodRes.data.success) {
            const p = prodRes.data.product;
            setName(p.name);
            setDescription(p.description);
            setSelectedCategories(p.categories ? p.categories.map(c => c._id || c) : []);
            setBrand(p.brand || '');
            setTagsInput(p.tags ? p.tags.join(', ') : '');
            setSku(p.sku);
            setBasePrice(p.basePrice);
            setDiscountPrice(p.discountPrice || 0);
            setImagesInput(p.images ? p.images.join('\n') : '');
            setWeight(p.weight || '');
            setDimensions(p.dimensions || '');
            setIsFeatured(p.isFeatured || false);
            setIsActive(p.isActive !== undefined ? p.isActive : true);
            setHasVariants(p.hasVariants || false);
            setTotalStock(p.totalStock || 0);

            if (p.attributes && p.attributes.length > 0) {
              setAttributes(p.attributes.map(a => ({
                name: a.name,
                valuesString: a.values.join(', ')
              })));
            }

            if (p.variants && p.variants.length > 0) {
              setVariants(p.variants);
            }
          }
        }
      } catch (err) {
        console.error('Failed to init product form', err);
      } finally {
        setLoading(false);
      }
    };

    initData();
  }, [id, isEditing]);

  // Attribute helpers
  const handleAddAttribute = () => {
    setAttributes([...attributes, { name: '', valuesString: '' }]);
  };

  const handleRemoveAttribute = (idx) => {
    setAttributes(attributes.filter((_, i) => i !== idx));
  };

  const handleAttributeChange = (idx, field, value) => {
    const updated = [...attributes];
    updated[idx][field] = value;
    setAttributes(updated);
  };

  // Generate Cartesian Product Combinations for Variants Matrix
  const handleGenerateVariants = () => {
    const validAttrs = attributes
      .filter(a => a.name.trim() && a.valuesString.trim())
      .map(a => ({
        name: a.name.trim(),
        values: a.valuesString.split(',').map(v => v.trim()).filter(Boolean)
      }));

    if (validAttrs.length === 0) {
      alert('Please define at least one attribute with comma-separated values.');
      return;
    }

    // Cartesian product function
    const cartesian = (arr) => {
      return arr.reduce((acc, curr) => {
        return acc.flatMap(c => curr.values.map(val => [...c, { name: curr.name, value: val }]));
      }, [[]]);
    };

    const combinations = cartesian(validAttrs);
    const baseSkuPrefix = sku.trim() || 'PROD';
    const baseUnitPrice = Number(basePrice) || 999;
    const baseDisc = Number(discountPrice) || 0;

    const generated = combinations.map((combo, idx) => {
      const code = combo.map(c => c.value.substring(0, 3).toUpperCase()).join('-');
      return {
        sku: `${baseSkuPrefix}-${code}-${idx + 1}`,
        attributeValues: combo,
        price: baseUnitPrice,
        discountPrice: baseDisc,
        stock: 10,
        image: '',
        isActive: true
      };
    });

    setVariants(generated);
    setHasVariants(true);
  };

  const handleVariantFieldChange = (idx, field, value) => {
    const updated = [...variants];
    updated[idx][field] = value;
    setVariants(updated);
  };

  const handleRemoveVariant = (idx) => {
    setVariants(variants.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    if (!name || !sku || basePrice === undefined) {
      setError('Product Title, Base SKU, and Base Price are required.');
      setSubmitting(false);
      return;
    }

    const imagesArray = imagesInput
      .split('\n')
      .map(url => url.trim())
      .filter(Boolean);

    const tagsArray = tagsInput
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);

    const formattedAttributes = attributes
      .filter(a => a.name.trim() && a.valuesString.trim())
      .map(a => ({
        name: a.name.trim(),
        values: a.valuesString.split(',').map(v => v.trim()).filter(Boolean)
      }));

    const payload = {
      name,
      description,
      categories: selectedCategories,
      brand,
      tags: tagsArray,
      sku: sku.trim(),
      basePrice: Number(basePrice),
      discountPrice: Number(discountPrice) || 0,
      images: imagesArray.length > 0 ? imagesArray : ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600'],
      weight,
      dimensions,
      isFeatured,
      isActive,
      hasVariants,
      attributes: hasVariants ? formattedAttributes : [],
      variants: hasVariants ? variants : [],
      totalStock: hasVariants
        ? variants.reduce((acc, v) => acc + (Number(v.stock) || 0), 0)
        : Number(totalStock)
    };

    try {
      if (isEditing) {
        await api.put(`/products/${id}`, payload);
      } else {
        await api.post('/products', payload);
      }
      navigate('/shop/products');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500">Loading product editor...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <Link
          to="/shop/products"
          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h2 className="text-2xl font-black text-slate-900">
            {isEditing ? 'Edit Product Catalog Item' : 'Create New Product'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure multi-attribute variant combinations with independent SKUs, prices, and inventory.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Core Product Information Card */}
        <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-6">
          <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
            <Package size={16} className="text-emerald-600" />
            Basic Product Details
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Product Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Premium Bio-Washed Cotton Crewneck T-Shirt"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Base SKU / Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. US-TSHIRT-01"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Base Regular Price (₹) *</label>
                <input
                  type="number"
                  required
                  value={basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Discount Price (₹)</label>
                <input
                  type="number"
                  value={discountPrice}
                  onChange={(e) => setDiscountPrice(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Product Description *</label>
              <textarea
                required
                rows={4}
                placeholder="Detailed specifications, features, fabric, and usage details..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
              ></textarea>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Brand Name</label>
                <input
                  type="text"
                  placeholder="e.g. Apex Tech, UrbanStyle"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tags (Comma-separated)</label>
                <input
                  type="text"
                  placeholder="e.g. organic, cotton, casual, summer"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">Categories (Select one or more)</label>
                <Link
                  to="/shop/categories"
                  target="_blank"
                  className="text-[11px] text-emerald-600 hover:text-emerald-700 font-medium hover:underline flex items-center gap-1"
                >
                  Manage Global Categories &rarr;
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50 max-h-48 overflow-y-auto">
                {categories.map((c) => {
                  const isChecked = selectedCategories.includes(c._id);
                  return (
                    <label key={c._id} className="flex items-center justify-between gap-1.5 p-1 rounded-md hover:bg-white text-xs text-slate-700 cursor-pointer transition">
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedCategories([...selectedCategories, c._id]);
                            } else {
                              setSelectedCategories(selectedCategories.filter(id => id !== c._id));
                            }
                          }}
                          className="rounded text-emerald-600 focus:ring-emerald-500 shrink-0"
                        />
                        <span className="truncate">{c.name}</span>
                      </div>
                      {c.isGlobal ? (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 border border-indigo-100 shrink-0">
                          Global
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-100 shrink-0">
                          Shop
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Image URLs (One image URL per line)
              </label>
              <textarea
                rows={3}
                placeholder="https://images.unsplash.com/...\nhttps://images.unsplash.com/..."
                value={imagesInput}
                onChange={(e) => setImagesInput(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
              ></textarea>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Weight</label>
                <input
                  type="text"
                  placeholder="e.g. 200g, 1.2 kg"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Dimensions</label>
                <input
                  type="text"
                  placeholder="e.g. 30 x 25 x 2 cm"
                  value={dimensions}
                  onChange={(e) => setDimensions(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-6 pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded text-emerald-600"
                />
                <span className="text-xs font-semibold text-slate-800">Mark as Featured on Homepage</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded text-emerald-600"
                />
                <span className="text-xs font-semibold text-slate-800">Active & Listed</span>
              </label>
            </div>
          </div>
        </div>

        {/* Variants Management Card */}
        <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Layers size={16} className="text-purple-600" />
                Product Variants Matrix
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Enable variants if this item has multiple sizes, colors, storage options, or shoe sizes.
              </p>
            </div>

            <label className="flex items-center gap-2 cursor-pointer bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <input
                type="checkbox"
                checked={hasVariants}
                onChange={(e) => setHasVariants(e.target.checked)}
                className="rounded text-emerald-600"
              />
              <span className="text-xs font-bold text-slate-800">Enable Multi-Variant</span>
            </label>
          </div>

          {!hasVariants ? (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 max-w-xs">
              <label className="block text-xs font-semibold text-slate-700">Standard Product Inventory Quantity</label>
              <input
                type="number"
                min="0"
                value={totalStock}
                onChange={(e) => setTotalStock(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500 bg-white"
              />
            </div>
          ) : (
            <div className="space-y-6">
              {/* Define Attributes */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Step 1: Define Attributes & Options
                  </span>
                  <button
                    type="button"
                    onClick={handleAddAttribute}
                    className="text-xs text-emerald-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={14} /> Add Another Attribute
                  </button>
                </div>

                <div className="space-y-3">
                  {attributes.map((attr, idx) => (
                    <div key={idx} className="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                      <div className="w-1/3">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase">Attribute Name</label>
                        <input
                          type="text"
                          placeholder="e.g. Size, Color, Storage"
                          value={attr.name}
                          onChange={(e) => handleAttributeChange(idx, 'name', e.target.value)}
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase">Options (Comma separated)</label>
                        <input
                          type="text"
                          placeholder="e.g. Small, Medium, Large OR Red, Blue"
                          value={attr.valuesString}
                          onChange={(e) => handleAttributeChange(idx, 'valuesString', e.target.value)}
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none"
                        />
                      </div>
                      {attributes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAttribute(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 self-end mb-0.5 cursor-pointer"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleGenerateVariants}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles size={14} /> Generate / Refresh Variant Matrix
                </button>
              </div>

              {/* Generated Variants Table */}
              {variants.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Step 2: Customize Variant Pricing, Stock & SKUs ({variants.length} combinations)
                  </span>

                  <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                          <th className="py-2.5 px-3">Variant Combination</th>
                          <th className="py-2.5 px-3">Unique SKU *</th>
                          <th className="py-2.5 px-3">Price (₹) *</th>
                          <th className="py-2.5 px-3">Discount (₹)</th>
                          <th className="py-2.5 px-3">Stock Units *</th>
                          <th className="py-2.5 px-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {variants.map((v, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="py-2 px-3 font-bold text-slate-800">
                              {v.attributeValues?.map(av => `${av.name}: ${av.value}`).join(' / ')}
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="text"
                                required
                                value={v.sku}
                                onChange={(e) => handleVariantFieldChange(idx, 'sku', e.target.value)}
                                className="w-36 px-2 py-1 text-xs font-mono border border-slate-300 rounded focus:outline-none"
                              />
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                required
                                value={v.price}
                                onChange={(e) => handleVariantFieldChange(idx, 'price', Number(e.target.value))}
                                className="w-24 px-2 py-1 text-xs border border-slate-300 rounded focus:outline-none"
                              />
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                value={v.discountPrice || 0}
                                onChange={(e) => handleVariantFieldChange(idx, 'discountPrice', Number(e.target.value))}
                                className="w-24 px-2 py-1 text-xs border border-slate-300 rounded focus:outline-none"
                              />
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                required
                                min="0"
                                value={v.stock}
                                onChange={(e) => handleVariantFieldChange(idx, 'stock', Number(e.target.value))}
                                className="w-20 px-2 py-1 text-xs font-bold border border-slate-300 rounded focus:outline-none"
                              />
                            </td>
                            <td className="py-2 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleRemoveVariant(idx)}
                                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                title="Remove Variant"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="p-4 bg-rose-50 text-rose-700 text-xs rounded-2xl border border-rose-200 flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <Link
            to="/shop/products"
            className="px-5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-100 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save size={16} /> {submitting ? 'Saving Product...' : 'Save Product Catalog Item'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ShopAdminProductForm;