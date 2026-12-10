import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Store,
  Mail,
  Phone,
  MapPin,
  Image as ImageIcon,
  Truck,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Eye,
  Lock,
  User,
  Sparkles,
  LayoutDashboard
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth, useAppDispatch } from '../../store/hooks';
import { fetchCurrentUser } from '../../store/slices/authSlice';

const NewShopkeeperPage = () => {
  const { user, isAuthenticated, isSuperAdmin } = useAuth();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  // If Super Admin, don't prefill with Super Admin's email/name
  const isSuperAdminUser = isSuperAdmin;

  const [formData, setFormData] = useState({
    name: '',
    email: isSuperAdminUser ? '' : (user?.email || ''),
    phone: isSuperAdminUser ? '' : (user?.phone || ''),
    address: '',
    description: '',
    logo: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400',
    banner: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200',
    flatRate: 40,
    freeShippingThreshold: 999,
    adminName: isSuperAdminUser ? '' : (user?.name || ''),
    adminEmail: '',
    adminPassword: ''
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdShop, setCreatedShop] = useState(null);
  const [createdMerchantEmail, setCreatedMerchantEmail] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const targetMerchantEmail = (formData.adminEmail || formData.email).trim().toLowerCase();

    // Prevent Super Admin from assigning their own email
    if (isSuperAdminUser && user?.email && targetMerchantEmail === user.email.toLowerCase()) {
      setError('Super Administrator email cannot be used as a shopkeeper account. Please provide a distinct merchant email.');
      setSubmitting(false);
      return;
    }

    // Require password if not logged in or if Super Admin onboarding a merchant
    if ((!isAuthenticated || isSuperAdminUser) && (!formData.adminPassword || formData.adminPassword.length < 6)) {
      setError('A secure shopkeeper password (at least 6 characters) is required to create the login account.');
      setSubmitting(false);
      return;
    }

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
      description: formData.description.trim(),
      logo: formData.logo.trim(),
      banner: formData.banner.trim(),
      flatRate: Number(formData.flatRate),
      freeShippingThreshold: Number(formData.freeShippingThreshold),
      adminName: formData.adminName.trim() || formData.name.trim() + ' Merchant',
      adminEmail: targetMerchantEmail,
      adminPassword: formData.adminPassword.trim()
    };

    try {
      const res = await api.post('/shops/merchant-register', payload);
      if (res.data.success) {
        setCreatedShop(res.data.shop);
        setCreatedMerchantEmail(targetMerchantEmail);

        // ONLY save new token if requester was a guest visitor
        // NEVER overwrite Super Admin's session with a merchant token
        if (!isAuthenticated && res.data.token) {
          localStorage.setItem('shopon_token', res.data.token);
          if (res.data.user) {
            localStorage.setItem('shopon_user', JSON.stringify(res.data.user));
          }
          dispatch(fetchCurrentUser());
        } else if (isAuthenticated && !isSuperAdminUser) {
          // If existing customer upgraded to shop admin, refresh profile
          dispatch(fetchCurrentUser());
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register shop. Please check your inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-8 md:p-10 text-white shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 opacity-10 pointer-events-none flex items-center pr-10">
            <Store size={260} />
          </div>
          <div className="relative z-10 max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold backdrop-blur-xs">
              <Sparkles size={14} /> ShopOn Merchant Onboarding
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              Register New Merchant Shop
            </h1>
            <p className="text-slate-300 text-sm leading-relaxed">
              Launch your independent digital storefront on ShopOn. Set up delivery rules, branding, merchant credentials, and start receiving multi-shop orders.
            </p>
          </div>
        </div>

        {/* Super Admin Notice if logged in */}
        {isSuperAdminUser && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 flex items-start gap-3">
            <ShieldCheck size={20} className="text-indigo-600 mt-0.5 shrink-0" />
            <div className="text-xs text-indigo-950">
              <span className="font-bold">Super Admin Registration Mode:</span> You are logged in as Platform Super Administrator. Use this form to onboard a new merchant and set their shopkeeper login credentials below. Your Super Administrator account will not be affected.
            </div>
          </div>
        )}

        {/* Customer Upgrade Notice */}
        {isAuthenticated && !isSuperAdminUser && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
            <Store size={20} className="text-emerald-600 mt-0.5 shrink-0" />
            <div className="text-xs text-emerald-950">
              <span className="font-bold">Merchant Account Upgrade:</span> You are currently signed in as <span className="font-semibold">{user?.email}</span>. Registering this shop will upgrade your account to Shop Administrator.
            </div>
          </div>
        )}

        {/* Success Confirmation Card */}
        {createdShop ? (
          <div className="bg-white rounded-3xl p-8 border border-emerald-200 shadow-xl space-y-6 animate-in fade-in zoom-in-95">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md shadow-emerald-50">
              <CheckCircle2 size={36} />
            </div>
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-black text-slate-900">
                "{createdShop.name}" Registered Successfully!
              </h2>
              <p className="text-slate-600 text-sm max-w-md mx-auto">
                The storefront and shopkeeper administrator account are now established.
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-slate-400 block font-medium">Shop Identifier</span>
                <span className="font-bold text-slate-800">{createdShop.slug}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Shopkeeper Login</span>
                <span className="font-bold text-indigo-600 truncate block">{createdMerchantEmail}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Store Status</span>
                <span className="font-bold text-emerald-600 capitalize">
                  {createdShop.status === 'pending' ? 'Pending Approval' : createdShop.status}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              {isSuperAdminUser ? (
                <>
                  <Link
                    to="/admin/shops"
                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-indigo-600/20 flex items-center gap-2"
                  >
                    <ShieldCheck size={18} /> Manage in Super Admin Portal
                  </Link>
                  <Link
                    to="/admin/dashboard"
                    className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-sm transition flex items-center gap-2"
                  >
                    <LayoutDashboard size={18} /> Admin Dashboard
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/shop/dashboard"
                    className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-emerald-600/20 flex items-center gap-2"
                  >
                    <Store size={18} /> Open Shop Admin Dashboard
                  </Link>
                  <Link
                    to="/login"
                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition flex items-center gap-2"
                  >
                    <Lock size={18} /> Sign In With Shopkeeper Account
                  </Link>
                </>
              )}

              <Link
                to={`/shops/${createdShop.slug}`}
                className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-sm transition flex items-center gap-2"
              >
                View Storefront <ArrowRight size={16} />
              </Link>
              <button
                onClick={() => {
                  setCreatedShop(null);
                  setCreatedMerchantEmail('');
                  setFormData({
                    name: '',
                    email: isSuperAdminUser ? '' : (user?.email || ''),
                    phone: isSuperAdminUser ? '' : (user?.phone || ''),
                    address: '',
                    description: '',
                    logo: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400',
                    banner: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200',
                    flatRate: 40,
                    freeShippingThreshold: 999,
                    adminName: '',
                    adminEmail: '',
                    adminPassword: ''
                  });
                }}
                className="px-5 py-3 text-slate-500 hover:text-slate-800 text-sm font-semibold cursor-pointer"
              >
                Register Another Shop
              </button>
            </div>
          </div>
        ) : (
          /* Registration Form */
          <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Store size={18} className="text-indigo-600" /> Shop Identification
                  </h3>
                  <p className="text-xs text-slate-400">Merchant name, public branding, and contact channels</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Shop Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Aura Electronics, Urban Denim"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Shop Official Email <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        required
                        placeholder="contact@store.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full pl-9 pr-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                      />
                      <Mail size={16} className="absolute left-3 top-3 text-slate-400" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Shop Phone Number <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        placeholder="+91 98765 43210"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full pl-9 pr-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                      />
                      <Phone size={16} className="absolute left-3 top-3 text-slate-400" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Physical Address</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="e.g. Shop 104, Nexus Mall, Bengaluru, Karnataka"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full pl-9 pr-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                    <MapPin size={16} className="absolute left-3 top-3 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Shop Description</label>
                  <textarea
                    rows={3}
                    placeholder="Briefly describe what your shop specializes in, quality guarantees, and brand story..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Media & Visual Branding */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="border-b border-slate-100 pb-2">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <ImageIcon size={18} className="text-indigo-600" /> Visual Branding & Media
                  </h3>
                  <p className="text-xs text-slate-400">Provide direct image URLs for storefront logo and banner</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Logo Image URL</label>
                    <input
                      type="text"
                      value={formData.logo}
                      onChange={(e) => setFormData({ ...formData, logo: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                    <div className="mt-2 flex items-center gap-2">
                      <img src={formData.logo} alt="Logo preview" className="w-10 h-10 object-cover rounded-lg border border-slate-200" onError={(e) => e.target.style.display = 'none'} />
                      <span className="text-[11px] text-slate-400">Square ratio recommended (400x400)</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Banner Image URL</label>
                    <input
                      type="text"
                      value={formData.banner}
                      onChange={(e) => setFormData({ ...formData, banner: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                    <div className="mt-2 flex items-center gap-2">
                      <img src={formData.banner} alt="Banner preview" className="w-20 h-10 object-cover rounded-lg border border-slate-200" onError={(e) => e.target.style.display = 'none'} />
                      <span className="text-[11px] text-slate-400">Wide banner ratio (1200x400)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Shipping & Delivery Settings */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="border-b border-slate-100 pb-2">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Truck size={18} className="text-indigo-600" /> Delivery & Shipping Settings
                  </h3>
                  <p className="text-xs text-slate-400">Flat shipping fees and free delivery qualification thresholds</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Flat Delivery Fee (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.flatRate}
                      onChange={(e) => setFormData({ ...formData, flatRate: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Free Delivery Min Order Value (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.freeShippingThreshold}
                      onChange={(e) => setFormData({ ...formData, freeShippingThreshold: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Shopkeeper Login Credentials Section */}
              <div className="space-y-4 pt-4 border-t border-slate-100 bg-indigo-50/50 p-5 rounded-2xl border border-indigo-100">
                <div className="border-b border-indigo-100/60 pb-2">
                  <h3 className="text-sm font-bold text-indigo-900 flex items-center gap-2">
                    <Lock size={16} className="text-indigo-600" />
                    Shopkeeper Login Account Credentials
                    {(!isAuthenticated || isSuperAdminUser) && <span className="text-rose-500 font-bold">*</span>}
                  </h3>
                  <p className="text-[11px] text-slate-600">
                    These credentials will be used by the shopkeeper to sign in at <span className="font-semibold text-indigo-700">/login</span> and manage the storefront dashboard.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Shopkeeper Name</label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Merchant Name"
                        value={formData.adminName}
                        onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                        className="w-full pl-9 pr-3.5 py-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-indigo-500"
                      />
                      <User size={15} className="absolute left-3 top-3 text-slate-400" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Shopkeeper Login Email <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        required
                        placeholder={formData.email || 'merchant@shop.com'}
                        value={formData.adminEmail}
                        onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                        className="w-full pl-9 pr-3.5 py-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-indigo-500"
                      />
                      <Mail size={15} className="absolute left-3 top-3 text-slate-400" />
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 block">Leave empty to use official shop email</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Create Login Password <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="password"
                        required={!isAuthenticated || isSuperAdminUser}
                        minLength={6}
                        placeholder="At least 6 characters"
                        value={formData.adminPassword}
                        onChange={(e) => setFormData({ ...formData, adminPassword: e.target.value })}
                        className="w-full pl-9 pr-3.5 py-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-indigo-500"
                      />
                      <Lock size={15} className="absolute left-3 top-3 text-slate-400" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Error Alert */}
              {error && (
                <div className="p-4 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2 border border-rose-100">
                  <AlertCircle size={18} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                <Link
                  to="/"
                  className="px-5 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition text-center"
                >
                  Cancel & Back to Store
                </Link>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 whitespace-nowrap shadow-lg shadow-indigo-600/20 cursor-pointer disabled:opacity-50"
                >
                  <Store size={16} />
                  {submitting ? 'Registering Shop...' : 'Register Merchant Shop'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default NewShopkeeperPage;
