import React, { useState, useEffect } from 'react';
import { Settings, Save, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../../api/axios';

const SuperAdminSettings = () => {
  const [formData, setFormData] = useState({
    siteName: 'ShopOn',
    currency: 'INR',
    currencySymbol: '₹',
    taxRatePercentage: 18,
    defaultShippingFee: 50,
    freeShippingThreshold: 999,
    contactEmail: 'support@shopon.com',
    contactPhone: '+91 98765 43210',
    enableCOD: true,
    enableOnlineSandbox: true,
    announcementBanner: '🚀 Grand Marketplace Launch! Free shipping on orders above ₹999.'
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const res = await api.get('/settings');
        if (res.data.success && res.data.settings) {
          setFormData(res.data.settings);
        }
      } catch (err) {
        console.error('Failed to load settings', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess('');
    setError('');

    try {
      const res = await api.put('/settings', formData);
      if (res.data.success) {
        setSuccess('Platform settings updated successfully!');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500">Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-black text-slate-900">Platform Settings</h2>
        <p className="text-xs text-slate-500 mt-0.5">Configure global marketplace defaults, tax policy, shipping thresholds, and gateways.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xs space-y-6">
        {/* Marketplace Identity */}
        <div>
          <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2 mb-4">
            Marketplace Identity & Currency
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Platform Name</label>
              <input
                type="text"
                required
                value={formData.siteName}
                onChange={(e) => setFormData({ ...formData, siteName: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Currency Code</label>
              <input
                type="text"
                required
                value={formData.currency}
                onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Currency Symbol</label>
              <input
                type="text"
                required
                value={formData.currencySymbol}
                onChange={(e) => setFormData({ ...formData, currencySymbol: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Taxes and Shipping Defaults */}
        <div>
          <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2 mb-4">
            Taxes & Delivery Policies
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Standard Tax Rate (%)</label>
              <input
                type="number"
                required
                value={formData.taxRatePercentage}
                onChange={(e) => setFormData({ ...formData, taxRatePercentage: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Default Flat Delivery Fee (₹)</label>
              <input
                type="number"
                required
                value={formData.defaultShippingFee}
                onChange={(e) => setFormData({ ...formData, defaultShippingFee: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Free Delivery Threshold (₹)</label>
              <input
                type="number"
                required
                value={formData.freeShippingThreshold}
                onChange={(e) => setFormData({ ...formData, freeShippingThreshold: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Contact and Announcement */}
        <div>
          <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2 mb-4">
            Support Contact & Announcements
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Official Support Email</label>
              <input
                type="email"
                required
                value={formData.contactEmail}
                onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Support Phone Helpline</label>
              <input
                type="text"
                required
                value={formData.contactPhone}
                onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Announcement Top Bar Text</label>
            <input
              type="text"
              value={formData.announcementBanner}
              onChange={(e) => setFormData({ ...formData, announcementBanner: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Payment Gateways */}
        <div>
          <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2 mb-4">
            Payment Methods Allowed
          </h3>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.enableOnlineSandbox}
                onChange={(e) => setFormData({ ...formData, enableOnlineSandbox: e.target.checked })}
                className="rounded text-indigo-600"
              />
              <span className="text-xs font-semibold text-slate-800">Online Sandbox Payment Gateway</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.enableCOD}
                onChange={(e) => setFormData({ ...formData, enableCOD: e.target.checked })}
                className="rounded text-indigo-600"
              />
              <span className="text-xs font-semibold text-slate-800">Cash on Delivery (COD)</span>
            </label>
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
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition flex items-center gap-2 shadow-md shadow-indigo-100 cursor-pointer disabled:opacity-50"
          >
            <Save size={16} /> {saving ? 'Updating...' : 'Save Platform Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SuperAdminSettings;

