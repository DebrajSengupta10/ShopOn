import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Store, Search, ShieldCheck, ArrowRight } from 'lucide-react';
import api from '../../api/axios';
import RatingStars from '../../components/common/RatingStars';

const ShopsPage = () => {
  const [shops, setShops] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchShops = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/shops${search ? `?search=${encodeURIComponent(search)}` : ''}`);
        if (res.data.success) {
          setShops(res.data.shops);
        }
      } catch (err) {
        console.error('Failed to fetch shops', err);
      } finally {
        setLoading(false);
      }
    };

    const debounceTimer = setTimeout(fetchShops, 300);
    return () => clearTimeout(debounceTimer);
  }, [search]);

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/30 text-indigo-300 text-xs font-semibold mb-3">
            <Store size={14} /> Multi-Shop Ecosystem
          </div>
          <h1 className="text-3xl font-extrabold">Explore Verified Stores</h1>
          <p className="text-slate-300 text-sm mt-1 max-w-xl">
            Each storefront operates independently with curated catalogs, customized discounts, and direct fulfillment.
          </p>
        </div>

        {/* Search */}
        <div className="w-full md:w-80 relative">
          <input
            type="text"
            placeholder="Search shops by name or focus..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white/10 text-white placeholder-slate-400 rounded-xl border border-white/20 focus:outline-none focus:bg-white focus:text-slate-900 transition text-sm"
          />
          <Search size={18} className="absolute left-3.5 top-3 text-slate-400" />
        </div>
      </div>

      {/* Grid of Shops */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-sm text-slate-500">Discovering independent merchants...</p>
        </div>
      ) : shops.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
          <Store size={40} className="mx-auto text-slate-400 mb-3" />
          <h3 className="font-bold text-slate-800 text-lg">No shops found</h3>
          <p className="text-sm text-slate-500 mt-1">Try modifying your search criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {shops.map((shop) => (
            <div
              key={shop._id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg transition flex flex-col justify-between"
            >
              <div className="h-36 relative bg-slate-100">
                <img src={shop.banner} alt={shop.name} className="w-full h-full object-cover" />
                <div className="absolute -bottom-6 left-5 w-16 h-16 rounded-xl border-4 border-white overflow-hidden bg-white shadow-md">
                  <img src={shop.logo} alt={shop.name} className="w-full h-full object-cover" />
                </div>
              </div>

              <div className="pt-8 p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 hover:text-indigo-600 transition">
                        <Link to={`/shops/${shop.slug}`}>{shop.name}</Link>
                      </h3>
                      <div className="mt-1">
                        <RatingStars rating={shop.rating || 5} count={shop.reviewCount || 0} />
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <ShieldCheck size={12} /> Active
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-3 line-clamp-2 leading-relaxed">
                    {shop.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">
                    {shop.productCount || 0} Products available
                  </span>
                  <Link
                    to={`/shops/${shop.slug}`}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition flex items-center gap-1 shadow-sm"
                  >
                    Enter Shop <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ShopsPage;

