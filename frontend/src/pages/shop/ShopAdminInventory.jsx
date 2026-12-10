import React, { useState, useEffect } from 'react';
import { Layers, AlertTriangle, CheckCircle2, Save, Search, RefreshCw } from 'lucide-react';
import api from '../../api/axios';

const ShopAdminInventory = () => {
  const [summary, setSummary] = useState(null);
  const [lowStockItems, setLowStockItems] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stockEdits, setStockEdits] = useState({});
  const [savingItem, setSavingItem] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const res = await api.get('/inventory');
      if (res.data.success) {
        setSummary(res.data.summary);
        setLowStockItems(res.data.lowStockItems);
        setAllProducts(res.data.allProducts);
      }
    } catch (err) {
      console.error('Failed to load inventory', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleStockChange = (key, value) => {
    setStockEdits({ ...stockEdits, [key]: value });
  };

  const handleSaveStock = async (productId, variantId) => {
    const key = variantId ? `${productId}_${variantId}` : `${productId}_base`;
    const newStock = stockEdits[key];

    if (newStock === undefined || newStock < 0) return;

    try {
      setSavingItem(key);
      await api.put('/inventory/stock', {
        productId,
        variantId,
        newStock: Number(newStock)
      });
      setSuccessMsg('Stock updated successfully!');
      setTimeout(() => setSuccessMsg(''), 2500);
      fetchInventory();
    } catch (err) {
      alert('Failed to update stock');
    } finally {
      setSavingItem(null);
    }
  };

  if (loading && !summary) {
    return (
      <div className="py-20 text-center">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500">Loading shop inventory...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Inventory & Stock</h2>
          <p className="text-xs text-slate-500 mt-0.5">Monitor stock levels, low-stock alerts, and perform instant inventory adjustments.</p>
        </div>

        <button
          onClick={fetchInventory}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw size={14} /> Refresh Stock
        </button>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-slate-400">Total Tracked Items</span>
          <div className="text-2xl font-black text-slate-900 mt-1">{summary?.totalItemsCount || 0}</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-emerald-600">In Healthy Stock (&gt; 5)</span>
          <div className="text-2xl font-black text-emerald-700 mt-1">{summary?.inStockCount || 0}</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-amber-600">Low Stock Warning (&le; 5)</span>
          <div className="text-2xl font-black text-amber-700 mt-1">{summary?.lowStockCount || 0}</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold text-rose-600">Out of Stock (0)</span>
          <div className="text-2xl font-black text-rose-700 mt-1">{summary?.outOfStockCount || 0}</div>
        </div>
      </div>

      {/* Stock Management Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="w-full sm:w-80 relative">
            <input
              type="text"
              placeholder="Search inventory by title or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
            />
            <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                <th className="py-3 px-6">Product / Variant Details</th>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Price</th>
                <th className="py-3 px-4">Current Stock</th>
                <th className="py-3 px-4">Quick Adjust Stock</th>
                <th className="py-3 px-6 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allProducts.map((p) => {
                if (p.hasVariants && p.variants && p.variants.length > 0) {
                  return p.variants.map((v) => {
                    const key = `${p._id}_${v._id}`;
                    const currentVal = stockEdits[key] !== undefined ? stockEdits[key] : v.stock;
                    const isLow = v.stock <= 5;

                    return (
                      <tr key={v._id} className="hover:bg-slate-50/60 transition">
                        <td className="py-3 px-6">
                          <div className="font-bold text-slate-900">{p.name}</div>
                          <div className="text-[11px] text-purple-600 font-semibold">
                            Variant: {v.attributeValues?.map(av => `${av.name}: ${av.value}`).join(' / ')}
                          </div>
                        </td>

                        <td className="py-3 px-4 font-mono font-bold text-slate-700">
                          {v.sku}
                        </td>

                        <td className="py-3 px-4 font-semibold text-slate-800">
                          ₹{v.discountPrice > 0 ? v.discountPrice : v.price}
                        </td>

                        <td className="py-3 px-4">
                          <span className={`font-bold px-2 py-0.5 rounded-md ${
                            v.stock === 0
                              ? 'bg-rose-100 text-rose-700'
                              : isLow
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}>
                            {v.stock} units
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <input
                            type="number"
                            min="0"
                            value={currentVal}
                            onChange={(e) => handleStockChange(key, e.target.value)}
                            className="w-20 px-2 py-1 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500 font-bold"
                          />
                        </td>

                        <td className="py-3 px-6 text-right">
                          <button
                            onClick={() => handleSaveStock(p._id, v._id)}
                            disabled={savingItem === key || currentVal === v.stock}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition text-xs cursor-pointer disabled:opacity-40"
                          >
                            {savingItem === key ? 'Saving...' : 'Save'}
                          </button>
                        </td>
                      </tr>
                    );
                  });
                } else {
                  const key = `${p._id}_base`;
                  const currentVal = stockEdits[key] !== undefined ? stockEdits[key] : p.totalStock;
                  const isLow = p.totalStock <= 5;

                  return (
                    <tr key={p._id} className="hover:bg-slate-50/60 transition">
                      <td className="py-3 px-6">
                        <div className="font-bold text-slate-900">{p.name}</div>
                        <div className="text-[11px] text-slate-400">Standard Single Product</div>
                      </td>

                      <td className="py-3 px-4 font-mono font-bold text-slate-700">
                        {p.sku}
                      </td>

                      <td className="py-3 px-4 font-semibold text-slate-800">
                        ₹{p.discountPrice > 0 ? p.discountPrice : p.basePrice}
                      </td>

                      <td className="py-3 px-4">
                        <span className={`font-bold px-2 py-0.5 rounded-md ${
                          p.totalStock === 0
                            ? 'bg-rose-100 text-rose-700'
                            : isLow
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {p.totalStock} units
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min="0"
                          value={currentVal}
                          onChange={(e) => handleStockChange(key, e.target.value)}
                          className="w-20 px-2 py-1 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500 font-bold"
                        />
                      </td>

                      <td className="py-3 px-6 text-right">
                        <button
                          onClick={() => handleSaveStock(p._id, null)}
                          disabled={savingItem === key || currentVal === p.totalStock}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition text-xs cursor-pointer disabled:opacity-40"
                        >
                          {savingItem === key ? 'Saving...' : 'Save'}
                        </button>
                      </td>
                    </tr>
                  );
                }
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ShopAdminInventory;

