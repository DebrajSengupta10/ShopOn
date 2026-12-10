import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, Plus, Search, Edit, Trash2, Layers, AlertCircle } from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';

const ShopAdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/products/admin/shop-products${search ? `?search=${encodeURIComponent(search)}` : ''}`);
      if (res.data.success) {
        setProducts(res.data.products);
      }
    } catch (err) {
      console.error('Failed to load shop products', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [search]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await api.delete(`/products/${id}`);
      fetchProducts();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete product');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Products & Variants</h2>
          <p className="text-xs text-slate-500 mt-0.5">Manage your store's item catalog, attributes, SKU variants, and pricing.</p>
        </div>

        <Link
          to="/shop/products/new"
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-emerald-100"
        >
          <Plus size={16} /> Add New Product
        </Link>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div className="w-full sm:w-80 relative">
          <input
            type="text"
            placeholder="Search by product title or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
          />
          <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                <th className="py-3.5 px-6">Product Item</th>
                <th className="py-3.5 px-4">Base SKU</th>
                <th className="py-3.5 px-4">Price / Discount</th>
                <th className="py-3.5 px-4">Variants</th>
                <th className="py-3.5 px-4">Total Stock</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50/60 transition">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                        <img src={p.images?.[0] || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600'} alt="" className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm line-clamp-1">{p.name}</div>
                        <div className="text-[11px] text-slate-400">{p.brand || 'No Brand'}</div>
                      </div>
                    </div>
                  </td>

                  <td className="py-4 px-4 font-mono font-bold text-slate-700">
                    {p.sku}
                  </td>

                  <td className="py-4 px-4">
                    <div className="font-bold text-slate-900">₹{p.basePrice.toLocaleString()}</div>
                    {p.discountPrice > 0 && (
                      <div className="text-emerald-600 font-medium text-[11px]">Disc: ₹{p.discountPrice.toLocaleString()}</div>
                    )}
                  </td>

                  <td className="py-4 px-4">
                    {p.hasVariants ? (
                      <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-bold text-[10px] border border-purple-200 flex items-center gap-1 w-fit">
                        <Layers size={10} /> {p.variants?.length || 0} Variants
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs">Single Item</span>
                    )}
                  </td>

                  <td className="py-4 px-4">
                    <span className={`font-bold ${p.totalStock <= 5 ? 'text-rose-600' : 'text-slate-800'}`}>
                      {p.totalStock} in stock
                    </span>
                  </td>

                  <td className="py-4 px-4">
                    <Badge status={p.isActive ? 'active' : 'inactive'} text={p.isActive ? 'Active' : 'Inactive'} size="xs" />
                  </td>

                  <td className="py-4 px-6 text-right space-x-2">
                    <Link
                      to={`/shop/products/edit/${p._id}`}
                      className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded-lg text-xs transition inline-block"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(p._id)}
                      className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-lg text-xs transition cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ShopAdminProducts;

