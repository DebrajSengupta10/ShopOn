import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Filter, Store, SlidersHorizontal, X, ChevronDown } from 'lucide-react';
import api from '../../api/axios';
import RatingStars from '../../components/common/RatingStars';

const ProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Filters state from URL or defaults
  const search = searchParams.get('search') || '';
  const selectedCategory = searchParams.get('category') || '';
  const selectedShop = searchParams.get('shopId') || '';
  const sort = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  useEffect(() => {
    const fetchFilters = async () => {
      try {
        const [catRes, shopRes] = await Promise.all([
          api.get('/categories?isGlobal=true'),
          api.get('/shops')
        ]);
        if (catRes.data.success) setCategories(catRes.data.categories);
        if (shopRes.data.success) setShops(shopRes.data.shops);
      } catch (err) {
        console.error('Failed to load filter choices', err);
      }
    };
    fetchFilters();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        let url = `/products?sort=${sort}`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        if (selectedCategory) url += `&category=${selectedCategory}`;
        if (selectedShop) url += `&shopId=${selectedShop}`;
        if (minPrice) url += `&minPrice=${minPrice}`;
        if (maxPrice) url += `&maxPrice=${maxPrice}`;

        const res = await api.get(url);
        if (res.data.success) {
          setProducts(res.data.products);
          setTotal(res.data.total);
        }
      } catch (err) {
        console.error('Failed to fetch products', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [search, selectedCategory, selectedShop, sort, minPrice, maxPrice]);

  const updateFilter = (key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams);
  };

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Title & Active Filter Bar */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Marketplace Catalog</h1>
          <p className="text-xs text-slate-500 mt-0.5">Showing {total} product(s) across all active independent shops</p>
        </div>

        {/* Sort selector */}
        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-600">Sort By:</label>
          <select
            value={sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="text-xs font-medium bg-white border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="popularity">Popularity & Rating</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1 space-y-4">
          {/* Mobile collapsible toggle */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="lg:hidden w-full flex items-center justify-between px-4 py-3 bg-white rounded-2xl border border-slate-200 shadow-xs text-sm font-bold text-slate-900 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Filter size={16} className="text-indigo-600" />
              <span>Filters</span>
              {(selectedCategory || selectedShop || minPrice || maxPrice || search) && (
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                  Active
                </span>
              )}
            </span>
            <ChevronDown
              size={18}
              className={`text-slate-500 transition-transform duration-200 ${mobileFiltersOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <div className={`${mobileFiltersOpen ? 'block' : 'hidden'} lg:block bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-6`}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Filter size={16} /> Filters
              </span>
              {(selectedCategory || selectedShop || minPrice || maxPrice || search) && (
                <button
                  onClick={clearAllFilters}
                  className="text-[11px] font-semibold text-rose-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  <X size={12} /> Clear all
                </button>
              )}
            </div>

            {/* Shop filter */}
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                Shop / Merchant
              </label>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                <button
                  onClick={() => updateFilter('shopId', '')}
                  className={`w-full text-left px-2.5 py-1.5 text-xs rounded-lg transition cursor-pointer ${!selectedShop ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                >
                  All Shops
                </button>
                {shops.map((shop) => (
                  <button
                    key={shop._id}
                    onClick={() => updateFilter('shopId', shop._id)}
                    className={`w-full text-left px-2.5 py-1.5 text-xs rounded-lg transition truncate cursor-pointer ${selectedShop === shop._id ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-600 hover:bg-slate-50'
                      }`}
                  >
                    {shop.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Category filter */}
            <div className="border-t border-slate-100 pt-4">
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                Categories
              </label>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                <button
                  onClick={() => updateFilter('category', '')}
                  className={`w-full text-left px-2.5 py-1.5 text-xs rounded-lg transition cursor-pointer ${!selectedCategory ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-600 hover:bg-slate-50'
                    }`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat._id}
                    onClick={() => updateFilter('category', cat.slug)}
                    className={`w-full text-left px-2.5 py-1.5 text-xs rounded-lg transition truncate cursor-pointer ${selectedCategory === cat.slug ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-600 hover:bg-slate-50'
                      }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Price range */}
            <div className="border-t border-slate-100 pt-4">
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
                Price Range (₹)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => updateFilter('minPrice', e.target.value)}
                  className="w-1/2 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                />
                <span className="text-slate-400">-</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => updateFilter('maxPrice', e.target.value)}
                  className="w-1/2 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <div className="lg:col-span-3">
          {loading ? (
            <div className="py-24 text-center">
              <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
              <p className="text-sm text-slate-500">Retrieving catalog products...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
              <SlidersHorizontal size={36} className="mx-auto text-slate-400 mb-2" />
              <h3 className="font-bold text-slate-800">No products match your filters</h3>
              <p className="text-xs text-slate-500 mt-1">Try resetting your active search or filters.</p>
              <button
                onClick={clearAllFilters}
                className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {products.map((product) => {
                const hasDiscount = (product.discountPrice > 0 && product.basePrice > product.discountPrice) || product.hasDiscount;
                const price = hasDiscount ? product.discountPrice : product.basePrice;
                const discountPercent = product.discountPercent || (hasDiscount ? Math.round(((product.basePrice - product.discountPrice) / product.basePrice) * 100) : 0);

                return (
                  <div
                    key={product._id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg transition flex flex-col group"
                  >
                    <Link to={`/products/${product.slug}`} className="relative h-56 bg-slate-100 overflow-hidden block">
                      <img
                        src={product.images?.[0] || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600'}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                      {hasDiscount && discountPercent > 0 && (
                        <span className="absolute top-3 left-3 bg-rose-600 text-white text-[11px] font-black px-2.5 py-1 rounded-lg shadow-md flex items-center gap-1 tracking-wide">
                          <span>{discountPercent}% OFF</span>
                        </span>
                      )}
                      {product.hasVariants && (
                        <span className="absolute bottom-3 left-3 bg-slate-900/80 text-white text-[10px] font-medium px-2 py-0.5 rounded backdrop-blur-xs">
                          {product.variants?.length} Options Available
                        </span>
                      )}
                    </Link>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        {product.shopId && (
                          <Link
                            to={`/shops/${product.shopId.slug}`}
                            className="text-[11px] font-semibold text-indigo-600 hover:underline flex items-center gap-1 mb-1 truncate"
                          >
                            <Store size={12} className="shrink-0" />
                            <span className="truncate">{product.shopId.name}</span>
                          </Link>
                        )}
                        <h3 className="font-bold text-slate-800 text-sm hover:text-indigo-600 transition line-clamp-2">
                          <Link to={`/products/${product.slug}`}>{product.name}</Link>
                        </h3>
                        <div className="mt-2">
                          <RatingStars rating={product.rating || 5} count={product.reviewCount || 0} />
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <div>
                          <div className="text-base font-extrabold text-slate-900">₹{price.toLocaleString()}</div>
                          {hasDiscount && (
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-xs text-slate-400 line-through">₹{product.basePrice.toLocaleString()}</span>
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                                {discountPercent}% off
                              </span>
                            </div>
                          )}
                        </div>
                        <Link
                          to={`/products/${product.slug}`}
                          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition"
                        >
                          Select
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;