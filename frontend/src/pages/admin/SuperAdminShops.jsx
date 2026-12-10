import React, { useState, useEffect } from 'react';
import { Store, Plus, Search, Edit, Eye, EyeOff, ShieldCheck, CheckCircle2, AlertCircle, Filter } from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';

const SuperAdminShops = () => {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingShop, setEditingShop] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    description: '',
    logo: '',
    banner: '',
    flatRate: 40,
    freeShippingThreshold: 999,
    status: 'active',
    isVisible: true
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchShops = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);
      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await api.get(`/shops${query}`);
      if (res.data.success) {
        setShops(res.data.shops);
      }
    } catch (err) {
      console.error('Failed to fetch shops', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShops();
  }, [search, statusFilter]);

  const openCreateModal = () => {
    setEditingShop(null);
    setFormData({
      name: '',
      email: '',
      phone: '',
      address: '',
      description: '',
      logo: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400',
      banner: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200',
      flatRate: 40,
      freeShippingThreshold: 999,
      status: 'active',
      isVisible: true
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (shop) => {
    setEditingShop(shop);
    setFormData({
      name: shop.name,
      email: shop.email,
      phone: shop.phone,
      address: shop.address || '',
      description: shop.description || '',
      logo: shop.logo || '',
      banner: shop.banner || '',
      flatRate: shop.shippingSettings?.flatRate || 40,
      freeShippingThreshold: shop.shippingSettings?.freeShippingThreshold || 999,
      status: shop.status,
      isVisible: shop.isVisible
    });
    setError('');
    setModalOpen(true);
  };

  const handleQuickApprove = async (shopId) => {
    try {
      await api.put(`/shops/${shopId}`, {
        status: 'active',
        isVisible: true
      });
      fetchShops();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve shop');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const payload = {
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      address: formData.address,
      description: formData.description,
      logo: formData.logo,
      banner: formData.banner,
      status: formData.status,
      isVisible: formData.isVisible,
      shippingSettings: {
        flatRate: Number(formData.flatRate),
        freeShippingThreshold: Number(formData.freeShippingThreshold)
      }
    };

    try {
      if (editingShop) {
        await api.put(`/shops/${editingShop._id}`, payload);
      } else {
        await api.post('/shops', payload);
      }
      setModalOpen(false);
      fetchShops();
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const pendingCount = shops.filter(s => s.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Shop Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">Approve, configure, and oversee independent merchant storefronts.</p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-indigo-100 cursor-pointer"
        >
          <Plus size={16} /> Register New Shop
        </button>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="w-full sm:w-80 relative">
          <input
            type="text"
            placeholder="Search shops by name, slug, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
          />
          <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter size={15} className="text-slate-400 shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-44 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500 bg-white"
          >
            <option value="">All Statuses ({shops.length})</option>
            <option value="pending">Pending Approval {pendingCount > 0 ? `(${pendingCount})` : ''}</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Pending Approval Alert Banner if any */}
      {pendingCount > 0 && !statusFilter && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-900 font-medium">
            <AlertCircle size={18} className="text-amber-600 shrink-0" />
            <span>
              You have <strong className="font-bold text-amber-800">{pendingCount} shopkeeper registration{pendingCount > 1 ? 's' : ''}</strong> awaiting review and activation.
            </span>
          </div>
          <button
            onClick={() => setStatusFilter('pending')}
            className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition"
          >
            Filter Pending
          </button>
        </div>
      )}

      {/* Shops Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                <th className="py-3.5 px-6">Shop Info</th>
                <th className="py-3.5 px-4">Admin / Owner</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Products</th>
                <th className="py-3.5 px-4">Total Sales</th>
                <th className="py-3.5 px-4">Status & Visibility</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Loading shops...
                  </td>
                </tr>
              ) : shops.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No shops found matching your criteria.
                  </td>
                </tr>
              ) : (
                shops.map((shop) => (
                  <tr key={shop._id} className="hover:bg-slate-50/60 transition">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                          <img src={shop.logo} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-sm">{shop.name}</div>
                          <div className="text-[11px] text-slate-400">/{shop.slug}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      {shop.ownerId ? (
                        <div>
                          <div className="font-semibold text-slate-800">{shop.ownerId.name}</div>
                          <div className="text-[11px] text-slate-400">{shop.ownerId.email}</div>
                          {shop.ownerId.phone && <div className="text-[10px] text-slate-400">{shop.ownerId.phone}</div>}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>

                    <td className="py-4 px-4 text-slate-600">
                      <div>{shop.email}</div>
                      <div className="text-slate-400">{shop.phone}</div>
                    </td>

                    <td className="py-4 px-4 font-bold text-slate-800">
                      {shop.productCount || 0}
                    </td>

                    <td className="py-4 px-4 font-black text-indigo-700">
                      ₹{(shop.totalSales || 0).toLocaleString()}
                    </td>

                    <td className="py-4 px-4 space-y-1">
                      <Badge status={shop.status} text={shop.status} size="xs" />
                      <div className="text-[10px] text-slate-400 flex items-center gap-1">
                        {shop.isVisible ? (
                          <span className="text-emerald-600 flex items-center gap-0.5"><Eye size={11} /> Public</span>
                        ) : (
                          <span className="text-slate-400 flex items-center gap-0.5"><EyeOff size={11} /> Hidden</span>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {shop.status === 'pending' && (
                          <button
                            onClick={() => handleQuickApprove(shop._id)}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition flex items-center gap-1 cursor-pointer shadow-xs"
                            title="Activate & approve shop"
                          >
                            <CheckCircle2 size={13} /> Approve
                          </button>
                        )}
                        <button
                          onClick={() => openEditModal(shop)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs transition cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for Create/Edit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              {editingShop ? 'Edit Shop Profile' : 'Register New Merchant Shop'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Shop Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Official Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Physical Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Logo URL</label>
                  <input
                    type="text"
                    value={formData.logo}
                    onChange={(e) => setFormData({ ...formData, logo: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Banner URL</label>
                  <input
                    type="text"
                    value={formData.banner}
                    onChange={(e) => setFormData({ ...formData, banner: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Flat Rate Shipping (₹)</label>
                  <input
                    type="number"
                    value={formData.flatRate}
                    onChange={(e) => setFormData({ ...formData, flatRate: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Free Delivery Min (₹)</label>
                  <input
                    type="number"
                    value={formData.freeShippingThreshold}
                    onChange={(e) => setFormData({ ...formData, freeShippingThreshold: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Operating Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                  >
                    <option value="active">Active</option>
                    <option value="pending">Pending Approval</option>
                    <option value="inactive">Deactivated</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="isVisible"
                    checked={formData.isVisible}
                    onChange={(e) => setFormData({ ...formData, isVisible: e.target.checked })}
                    className="rounded text-indigo-600"
                  />
                  <label htmlFor="isVisible" className="text-xs text-slate-700 font-semibold">Visible to Public Buyers</label>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle size={16} /> {error}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save Shop'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminShops;
