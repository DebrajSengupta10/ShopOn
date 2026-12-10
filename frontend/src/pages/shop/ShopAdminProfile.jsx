import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, Save, CheckCircle2, AlertCircle, Trash2, AlertTriangle, X, RefreshCw } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../store/hooks';

const ShopAdminProfile = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    logo: '',
    banner: '',
    email: '',
    phone: '',
    address: '',
    flatRate: 40,
    freeShippingThreshold: 999
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Delete account state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') {
      setDeleteError('Please type DELETE in capital letters to confirm.');
      return;
    }
    try {
      setDeleteLoading(true);
      setDeleteError('');
      const res = await api.delete('/auth/profile');
      if (res.data.success) {
        setShowDeleteModal(false);
        logout();
        navigate('/', { replace: true });
      }
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Failed to delete account. Please try again.');
    } finally {
      setDeleteLoading(false);
    }
  };

  useEffect(() => {
    const fetchShopProfile = async () => {
      try {
        setLoading(true);
        const res = await api.get('/shops/admin/me');
        if (res.data.success && res.data.shop) {
          const s = res.data.shop;
          setFormData({
            name: s.name,
            description: s.description || '',
            logo: s.logo || '',
            banner: s.banner || '',
            email: s.email,
            phone: s.phone,
            address: s.address || '',
            flatRate: s.shippingSettings?.flatRate !== undefined ? s.shippingSettings.flatRate : 40,
            freeShippingThreshold: s.shippingSettings?.freeShippingThreshold !== undefined ? s.shippingSettings.freeShippingThreshold : 999
          });
        }
      } catch (err) {
        console.error('Failed to load shop profile', err);
      } finally {
        setLoading(false);
      }
    };

    fetchShopProfile();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess('');
    setError('');

    const payload = {
      name: formData.name,
      description: formData.description,
      logo: formData.logo,
      banner: formData.banner,
      email: formData.email,
      phone: formData.phone,
      address: formData.address,
      shippingSettings: {
        flatRate: Number(formData.flatRate),
        freeShippingThreshold: Number(formData.freeShippingThreshold)
      }
    };

    try {
      const res = await api.put('/shops/admin/me', payload);
      if (res.data.success) {
        setSuccess('Shop profile updated successfully!');
        if (user.shop) {
          updateUser({ shop: { ...user.shop, ...payload } });
        }
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update shop profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500">Loading shop profile...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-black text-slate-900">Shop Profile Settings</h2>
        <p className="text-xs text-slate-500 mt-0.5">Customize your storefront branding, customer contact details, and shipping policies.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xs space-y-6">
        <div>
          <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2 mb-4">Branding</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Store Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Store Logo URL</label>
                <input
                  type="text"
                  value={formData.logo}
                  onChange={(e) => setFormData({ ...formData, logo: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Store Banner URL</label>
                <input
                  type="text"
                  value={formData.banner}
                  onChange={(e) => setFormData({ ...formData, banner: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Store Description & Bio</label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
              ></textarea>
            </div>
          </div>
        </div>

        <div>
          <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2 mb-4">Contact & Location</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Warehouse / Business Address</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div>
          <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2 mb-4">Store Shipping Defaults</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Standard Delivery Fee (₹)</label>
              <input
                type="number"
                required
                value={formData.flatRate}
                onChange={(e) => setFormData({ ...formData, flatRate: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Free Delivery Order Threshold (₹)</label>
              <input
                type="number"
                required
                value={formData.freeShippingThreshold}
                onChange={(e) => setFormData({ ...formData, freeShippingThreshold: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        {success && (
          <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 size={16} /> {success}
          </div>
        )}

        {error && (
          <div className="p-3 bg-rose-50 text-rose-800 border border-rose-200 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition flex items-center gap-2 shadow-md shadow-emerald-100 cursor-pointer disabled:opacity-50"
          >
            <Save size={16} /> {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>

      {/* Danger Zone: Account Deletion (Excluded for Super Admin) */}
      {user?.role !== 'super_admin' && (
        <div className="bg-white p-6 rounded-3xl border border-rose-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-bold text-base text-rose-700 border-b border-rose-100 pb-3">
            <AlertTriangle size={18} className="text-rose-600" />
            <h2>Danger Zone</h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-rose-50/50 border border-rose-200">
            <div>
              <h3 className="text-sm font-bold text-rose-950">Delete Shop Admin Account</h3>
              <p className="text-xs text-rose-700/90 mt-1 max-w-xl leading-relaxed">
                Permanently delete your personal shop admin account and credentials. Your store catalog and historical data are preserved in the platform.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDeleteConfirmText('');
                setDeleteError('');
                setShowDeleteModal(true);
              }}
              className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition cursor-pointer shrink-0 shadow-xs flex items-center justify-center gap-1.5"
            >
              <Trash2 size={14} />
              <span>Delete My Account</span>
            </button>
          </div>
        </div>
      )}

      {/* Delete Account Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 border border-rose-200 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-rose-600 font-bold text-base">
                <AlertTriangle size={20} />
                <h3>Delete Account Confirmation</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1.5 leading-relaxed">
              <p className="font-bold">Are you sure you want to delete your Shop Admin account?</p>
              <p>
                Your login credentials and account (<span className="font-semibold">{user?.email}</span>) will be permanently deleted.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                To confirm, type <span className="font-bold text-rose-600 font-mono">DELETE</span> below:
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => {
                  setDeleteConfirmText(e.target.value);
                  if (deleteError) setDeleteError('');
                }}
                placeholder="Type DELETE to confirm"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-rose-500 font-mono"
              />
            </div>

            {deleteError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={deleteLoading}
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteLoading || deleteConfirmText !== 'DELETE'}
                onClick={handleDeleteAccount}
                className="px-5 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
              >
                {deleteLoading ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={13} />
                    <span>Permanently Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShopAdminProfile;

