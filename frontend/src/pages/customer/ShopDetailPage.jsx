import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Store, Mail, Phone, MapPin, Search, ShieldCheck } from 'lucide-react';
import api from '../../api/axios';
import RatingStars from '../../components/common/RatingStars';

const ShopDetailPage = () => {
  const { slug } = useParams();
  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  useEffect(() => {
    const fetchShopAndProducts = async () => {
      try {
        setLoading(true);
        const shopRes = await api.get(`/shops/${slug}`);
        if (shopRes.data.success) {
          const shopData = shopRes.data.shop;
          setShop(shopData);

          // Fetch products for this shop
          let productUrl = `/products?shopId=${shopData._id}`;
          if (search) productUrl += `&search=${encodeURIComponent(search)}`;
          if (selectedCategory) productUrl += `&category=${selectedCategory}`;

          const prodRes = await api.get(productUrl);
          if (prodRes.data.success) {
            setProducts(prodRes.data.products);
          }
        }
      } catch (err) {
        console.error('Failed to load shop details', err);
      } finally {
        setLoading(false);
      }
    };

    fetchShopAndProducts();
  }, [slug, search, selectedCategory]);

  if (loading && !shop) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500">Entering storefront...</p>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-800">Shop Not Found</h2>
        <p className="text-slate-500 mt-2">The shop you are looking for does not exist or has been deactivated.</p>
        <Link to="/shops" className="mt-4 inline-block px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold">
          Back to all shops
        </Link>
      </div>
    );
  }

  return (
    <div className="pb-16 space-y-8">
      {/* Shop Storefront Header */}
      <div className="relative bg-slate-900">
        <div className="h-56 md:h-72 w-full overflow-hidden opacity-50">
          <img src={shop.banner} alt={shop.name} className="w-full h-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>

        <div className="container mx-auto px-4">
          <div className="relative -mt-16 pb-6 flex flex-col md:flex-row items-start md:items-end gap-6 text-white">
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl border-4 border-white overflow-hidden bg-white shadow-xl shrink-0">
              <img src={shop.logo} alt={shop.name} className="w-full h-full object-cover" />
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-extrabold">{shop.name}</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-semibold flex items-center gap-1">
                  <ShieldCheck size={13} /> Verified Merchant
                </span>
              </div>

              <p className="text-xs md:text-sm text-slate-300 max-w-2xl leading-relaxed">
                {shop.description}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-1">
                <RatingStars rating={shop.rating || 5} count={shop.reviewCount || 0} />
                <span className="flex items-center gap-1"><Phone size={13} /> {shop.phone}</span>
                <span className="flex items-center gap-1"><Mail size={13} /> {shop.email}</span>
                {shop.address && <span className="flex items-center gap-1"><MapPin size={13} /> {shop.address}</span>}
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-md border border-white/20 p-4 rounded-xl text-xs space-y-1 shrink-0">
              <div className="font-semibold text-white">Store Shipping Policy:</div>
              <div className="text-slate-300">Standard Delivery: ₹{shop.shippingSettings?.flatRate || 40}</div>
              <div className="text-emerald-400 font-medium">Free Delivery: Orders &gt; ₹{shop.shippingSettings?.freeShippingThreshold || 999}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content & Products */}
      <div className="container mx-auto px-4">
        {/* Controls: Search inside shop & Category Filter */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSelectedCategory('')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                selectedCategory === ''
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Store Items
            </button>
            {shop.categories?.map((cat) => (
              <button
                key={cat._id}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                  selectedCategory === cat.slug
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="w-full md:w-72 relative">
            <input
              type="text"
              placeholder={`Search within ${shop.name}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500 focus:bg-white transition"
            />
            <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
          </div>
        </div>

        {/* Product Catalog */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">
              Products by {shop.name} ({products.length})
            </h2>
          </div>

          {products.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
              <Store size={40} className="mx-auto text-slate-400 mb-2" />
              <h3 className="font-semibold text-slate-700">No products match your criteria</h3>
              <p className="text-xs text-slate-500 mt-1">Try clearing your search query or category filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {products.map((product) => {
                const hasDiscount = (product.discountPrice > 0 && product.basePrice > product.discountPrice) || product.hasDiscount;
                const price = hasDiscount ? product.discountPrice : product.basePrice;
                const discountPercent = product.discountPercent || (hasDiscount ? Math.round(((product.basePrice - product.discountPrice) / product.basePrice) * 100) : 0);

                return (
                  <div
                    key={product._id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg transition flex flex-col group"
                  >
                    <Link to={`/products/${product.slug}`} className="relative h-52 bg-slate-100 overflow-hidden block">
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
                        <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">
                          {product.brand || 'Original Brand'}
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm hover:text-indigo-600 transition line-clamp-2">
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
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition"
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

export default ShopDetailPage;

