import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  Percent,
  Tag,
  Copy,
  Check,
  Store,
  Sparkles,
  Search,
  Filter,
  Calendar,
  ShieldCheck,
  ArrowRight,
  ShoppingBag,
  ExternalLink,
  Flame,
  Info
} from 'lucide-react';
import api from '../../api/axios';

const CouponsPage = () => {
  const [coupons, setCoupons] = useState([]);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedShop, setSelectedShop] = useState('');
  const [discountType, setDiscountType] = useState('');
  const [copiedCode, setCopiedCode] = useState(null);

  useEffect(() => {
    const fetchCouponsAndShops = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (search) params.append('search', search);
        if (selectedShop) params.append('shopId', selectedShop);
        if (discountType) params.append('discountType', discountType);

        const query = params.toString() ? `?${params.toString()}` : '';
        const [couponsRes, shopsRes] = await Promise.all([
          api.get(`/coupons/public${query}`),
          api.get('/shops')
        ]);

        if (couponsRes.data.success) {
          setCoupons(couponsRes.data.coupons);
        }
        if (shopsRes.data.success) {
          setShops(shopsRes.data.shops);
        }
      } catch (err) {
        console.error('Failed to load coupons:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCouponsAndShops();
  }, [search, selectedShop, discountType]);

  const handleCopy = (code) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedCode(code);
    setTimeout(() => {
      setCopiedCode(null);
    }, 2500);
  };

  return (
    <div className="bg-slate-50 min-h-screen py-8 px-4">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Hero Banner */}
        <div className="bg-gradient-to-r from-violet-950 via-indigo-900 to-slate-900 rounded-3xl p-8 md:p-12 text-white shadow-2xl relative overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 opacity-10 pointer-events-none flex items-center pr-12">
            <Ticket size={300} />
          </div>
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-300 text-xs font-bold backdrop-blur-xs">
              <Flame size={14} className="text-amber-400 animate-pulse" /> Verified Merchant Coupons
            </div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-tight">
              Exclusive Shop Coupons & Discounts
            </h1>
            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
              Browse special discount codes published directly by independent shopkeepers. Copy your favorite codes and apply them at checkout to save on electronics, fashion, lifestyle, and more.
            </p>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="bg-white p-4 md:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="w-full md:w-80 relative">
            <input
              type="text"
              placeholder="Search by code, offer, or shop..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500 focus:bg-white transition"
            />
            <Search size={16} className="absolute left-3 top-3 text-slate-400" />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Filter by Shop */}
            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <Store size={15} className="text-slate-400 shrink-0" />
              <select
                value={selectedShop}
                onChange={(e) => setSelectedShop(e.target.value)}
                className="w-full sm:w-48 px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">All Stores ({shops.length})</option>
                <option value="global">Platform Wide Deals</option>
                {shops.map((s) => (
                  <option key={s._id || s.id} value={s._id || s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter by Discount Type */}
            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <Percent size={15} className="text-slate-400 shrink-0" />
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value)}
                className="w-full sm:w-40 px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">All Discount Types</option>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Flat Amount (₹)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Coupons Grid */}
        {loading ? (
          <div className="py-20 text-center">
            <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-xs text-slate-500 font-medium">Fetching verified merchant coupons...</p>
          </div>
        ) : coupons.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-xs space-y-4 max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto">
              <Ticket size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Coupons Available</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              No published coupons matched your search criteria. Check back soon or reset your filters to see newly published merchant deals!
            </p>
            <button
              onClick={() => { setSearch(''); setSelectedShop(''); setDiscountType(''); }}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-md shadow-indigo-100"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {coupons.map((c) => {
              const isShopSpecific = Boolean(c.shop);
              const shopData = c.shop || (typeof c.shopId === 'object' ? c.shopId : null);
              const isCopied = copiedCode === c.code;

              return (
                <div
                  key={c._id || c.id}
                  className="bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden group relative"
                >
                  {/* Top Bar / Store Attribution */}
                  <div className="p-5 pb-4 border-b border-dashed border-slate-200 bg-gradient-to-b from-slate-50/70 to-white">
                    <div className="flex items-center justify-between gap-3">
                      {isShopSpecific && shopData ? (
                        <Link
                          to={`/shops/${shopData.slug}`}
                          className="flex items-center gap-2.5 group/shop hover:opacity-85 transition"
                        >
                          <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 overflow-hidden shrink-0 shadow-xs">
                            <img
                              src={shopData.logo || 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400'}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] uppercase font-bold text-indigo-600 tracking-wider block">
                              Store Offer
                            </span>
                            <div className="text-xs font-bold text-slate-900 truncate group-hover/shop:text-indigo-600 transition">
                              {shopData.name}
                            </div>
                          </div>
                        </Link>
                      ) : (
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                            <Sparkles size={16} />
                          </div>
                          <div>
                            <span className="text-[10px] uppercase font-bold text-indigo-600 tracking-wider block">
                              All Shops
                            </span>
                            <div className="text-xs font-bold text-slate-900">
                              Marketplace Sitewide Deal
                            </div>
                          </div>
                        </div>
                      )}

                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Active Deal
                      </span>
                    </div>

                    {/* Discount Value */}
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-3xl font-black text-slate-900 tracking-tight">
                        {c.discountType === 'percentage' ? `${c.discountValue}%` : `₹${c.discountValue}`}
                      </span>
                      <span className="text-sm font-extrabold uppercase text-indigo-600">
                        {c.discountType === 'percentage' ? 'OFF' : 'FLAT DISCOUNT'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 mt-1 line-clamp-2 min-h-[32px]">
                      {c.description || (c.discountType === 'percentage' ? `Get ${c.discountValue}% off on qualifying purchases` : `Save flat ₹${c.discountValue} on your order`)}
                    </p>
                  </div>

                  {/* Conditions & Details */}
                  <div className="p-5 py-4 space-y-2.5 text-xs text-slate-500">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Min. Order Value</span>
                      <span className="font-semibold text-slate-800">
                        {c.minOrderValue > 0 ? `₹${c.minOrderValue.toLocaleString()}` : 'No minimum'}
                      </span>
                    </div>

                    {c.maxDiscount > 0 && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Max Discount</span>
                        <span className="font-semibold text-slate-800">
                          ₹{c.maxDiscount.toLocaleString()}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Valid Until</span>
                      <span className="font-semibold text-slate-800 flex items-center gap-1">
                        <Calendar size={12} className="text-slate-400" />
                        {new Date(c.validUntil).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Coupon Code Box & Actions */}
                  <div className="p-5 pt-3 bg-slate-50/80 border-t border-slate-100 space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-white border border-dashed border-indigo-300 rounded-xl px-3.5 py-2 flex items-center justify-between font-mono">
                        <span className="font-black text-xs text-indigo-950 tracking-wider">
                          {c.code}
                        </span>
                        <span className="text-[10px] text-slate-400 font-sans font-medium uppercase">
                          Code
                        </span>
                      </div>

                      <button
                        onClick={() => handleCopy(c.code)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs ${
                          isCopied
                            ? 'bg-emerald-600 text-white shadow-emerald-200'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200'
                        }`}
                        title="Copy code"
                      >
                        {isCopied ? (
                          <>
                            <Check size={14} /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy size={14} /> Copy
                          </>
                        )}
                      </button>
                    </div>

                    {/* Shop Button */}
                    {isShopSpecific && shopData ? (
                      <Link
                        to={`/shops/${shopData.slug}`}
                        className="w-full py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-xs"
                      >
                        <Store size={14} className="text-indigo-600" /> Shop at {shopData.name} <ArrowRight size={13} />
                      </Link>
                    ) : (
                      <Link
                        to="/products"
                        className="w-full py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-xs"
                      >
                        <ShoppingBag size={14} className="text-indigo-600" /> Browse Marketplace Products <ArrowRight size={13} />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* How to use coupons guide banner */}
        <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-indigo-900 font-bold text-base">
            <Info size={20} className="text-indigo-600" /> How to use shop coupons on ShopOn
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 text-xs">
            <div className="space-y-1.5 p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold inline-flex items-center justify-center text-xs mb-1">
                1
              </span>
              <div className="font-bold text-slate-900 text-sm">Copy Coupon Code</div>
              <p className="text-slate-500 leading-relaxed">
                Click the "Copy" button next to any verified coupon code above to save it to your clipboard.
              </p>
            </div>

            <div className="space-y-1.5 p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold inline-flex items-center justify-center text-xs mb-1">
                2
              </span>
              <div className="font-bold text-slate-900 text-sm">Add Items to Cart</div>
              <p className="text-slate-500 leading-relaxed">
                Visit the merchant's store and add qualifying items to meet the minimum order requirement.
              </p>
            </div>

            <div className="space-y-1.5 p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold inline-flex items-center justify-center text-xs mb-1">
                3
              </span>
              <div className="font-bold text-slate-900 text-sm">Apply at Checkout</div>
              <p className="text-slate-500 leading-relaxed">
                Paste the coupon code into the coupon field in your Shopping Cart or Checkout page for instant savings!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CouponsPage;
