import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Store,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  ChevronRight,
  ShoppingBag,
  Radio,
  Headphones,
  Tag,
  CheckCircle2,
  Layers
} from 'lucide-react';
import api from '../../api/axios';
import RatingStars from '../../components/common/RatingStars';

const FEATURE_ICONS = {
  ShieldCheck: ShieldCheck,
  ShoppingBag: ShoppingBag,
  Radio: Radio,
  Headphones: Headphones,
  Sparkles: Sparkles,
  Layers: Layers
};

const DynamicProductShowcase = ({ sec, fallbackProducts }) => {
  const content = sec.content || {};
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const fallbackRef = useRef(fallbackProducts);
  fallbackRef.current = fallbackProducts;

  useEffect(() => {
    let isMounted = true;
    const fetchShowcaseProducts = async () => {
      try {
        if (products.length === 0) setLoading(true);
        const params = {
          limit: content.limit || 8,
          sort: content.sortBy || 'newest'
        };
        if (content.category) {
          params.category = content.category;
        }
        if (content.filter === 'featured') {
          params.isFeatured = true;
        }

        const res = await api.get('/products', { params });
        if (isMounted) {
          if (res.data.success && res.data.products && res.data.products.length > 0) {
            setProducts(res.data.products);
          } else {
            setProducts((fallbackRef.current || []).slice(0, content.limit || 8));
          }
        }
      } catch (err) {
        if (isMounted) {
          setProducts((fallbackRef.current || []).slice(0, content.limit || 8));
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchShowcaseProducts();
    return () => {
      isMounted = false;
    };
  }, [sec._id, sec.id, content.category, content.sortBy, content.limit, content.filter]);

  const targetLink = content.category
    ? `/products?category=${content.category}&sort=${content.sortBy || 'newest'}`
    : `/products?sort=${content.sortBy || 'newest'}`;

  const sortLabel = {
    price_asc: 'Lowest Price First',
    price_desc: 'Highest Price First',
    newest: 'New Arrivals',
    popularity: 'Popular',
    rating: 'Top Rated'
  }[content.sortBy] || 'Hot Picks';

  return (
    <section className="container mx-auto px-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 sm:mb-8">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{sec.title}</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap">
              <TrendingUp size={12} /> {sortLabel}
            </span>
          </div>
          {sec.subtitle && <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{sec.subtitle}</p>}
        </div>
        <Link to={targetLink} className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 shrink-0 whitespace-nowrap self-start sm:self-auto">
          See all products <ChevronRight size={16} />
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[...Array(content.limit || 4)].map((_, i) => (
            <div key={i} className="bg-slate-100 rounded-2xl h-80 animate-pulse border border-slate-200"></div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((product) => {
            const hasDiscount = (product.discountPrice > 0 && product.basePrice > product.discountPrice) || product.hasDiscount;
            const price = hasDiscount ? product.discountPrice : product.basePrice;
            const discountPercent = product.discountPercent || (hasDiscount ? Math.round(((product.basePrice - product.discountPrice) / product.basePrice) * 100) : 0);

            return (
              <div
                key={product._id || product.id}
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
                    <span className="absolute bottom-3 left-3 bg-slate-900/80 text-white text-[10px] font-medium px-2 py-0.5 rounded-md backdrop-blur-xs">
                      Multiple Variants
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
                      className="px-3 py-1.5 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold rounded-lg transition"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

const HomePage = () => {
  const [sections, setSections] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [shops, setShops] = useState([]);
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const [prodRes, shopsRes, catRes, setRes, secRes] = await Promise.all([
          api.get('/products?isFeatured=true&limit=12'),
          api.get('/shops?limit=8'),
          api.get('/categories?isGlobal=true'),
          api.get('/settings'),
          api.get('/sections')
        ]);

        if (prodRes.data.success) setFeaturedProducts(prodRes.data.products);
        if (shopsRes.data.success) setShops(shopsRes.data.shops);
        if (catRes.data.success) setCategories(catRes.data.categories);
        if (setRes.data.success) setSettings(setRes.data.settings);
        if (secRes.data.success) setSections(secRes.data.sections);
      } catch (err) {
        console.error('Home data load error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadHomeData();
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-slate-500 font-medium">Loading ShopOn Marketplace...</p>
      </div>
    );
  }

  // Fallback hero if dynamic section not yet present
  const defaultHero = {
    title: 'Discover Multi-Shop Brands & Unified Checkout',
    subtitle: 'Browse hand-picked independent electronics, contemporary apparel, and local specialty stores.',
    imageUrl: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1600',
    badgeText: 'Multi-Shop E-Commerce Redefined',
    cta1Text: 'Explore Products',
    cta1Link: '/products',
    cta2Text: 'View Verified Shops',
    cta2Link: '/shops'
  };

  /**
   * Dynamically render each section configured by the Super Admin
   */
  const renderSection = (sec) => {
    const content = sec.content || {};

    switch (sec.type) {
      // 1. Hero Banner Section
      case 'hero_banner': {
        const heroBg = content.imageUrl || defaultHero.imageUrl;
        const badge = content.badgeText || defaultHero.badgeText;
        const cta1Text = content.cta1Text || defaultHero.cta1Text;
        const cta1Link = content.cta1Link || defaultHero.cta1Link;
        const cta2Text = content.cta2Text || defaultHero.cta2Text;
        const cta2Link = content.cta2Link || defaultHero.cta2Link;

        return (
          <section key={sec._id || sec.id} className="relative overflow-hidden bg-slate-900 text-white">
            <div className="absolute inset-0 opacity-30">
              <img
                src={heroBg}
                alt="Hero Background"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/85 to-transparent"></div>

            <div className="relative container mx-auto px-4 md:px-8 py-14 md:py-20">
              <div className="max-w-2xl text-left flex flex-col items-start">
                {badge && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-4 w-fit backdrop-blur-xs">
                    <Sparkles size={14} /> {badge}
                  </div>
                )}
                <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-white mb-4 leading-tight">
                  {sec.title}
                </h1>
                {sec.subtitle && (
                  <p className="text-sm md:text-base text-slate-300 mb-6 leading-relaxed max-w-xl">
                    {sec.subtitle}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3">
                  {cta1Text && (
                    <Link
                      to={cta1Link}
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition"
                    >
                      {cta1Text} <ArrowRight size={16} />
                    </Link>
                  )}
                  {cta2Text && (
                    <Link
                      to={cta2Link}
                      className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white text-sm font-semibold rounded-xl backdrop-blur-xs border border-white/20 transition flex items-center gap-2"
                    >
                      <Store size={16} /> {cta2Text}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      }

      // 2. Features & Trust Grid
      case 'features_grid': {
        const features = content.features || [
          { title: 'Independent Verified Stores', desc: 'Direct merchant fulfillment & inventory', icon: 'ShieldCheck' },
          { title: 'Unified Single Checkout', desc: 'Combine products from multiple shops into one cart', icon: 'ShoppingBag' },
          { title: 'Live Telemetry & Tracking', desc: 'Instant real-time order status streamed via Socket.io', icon: 'Radio' },
          { title: 'Customer Care & Helpline', desc: 'Centralized support and dispute resolution', icon: 'Headphones' }
        ];

        return (
          <section key={sec._id || sec.id} className="container mx-auto px-4">
            {(sec.title || sec.subtitle) && (
              <div className="text-center max-w-2xl mx-auto mb-10 space-y-1">
                {sec.title && <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900">{sec.title}</h2>}
                {sec.subtitle && <p className="text-xs md:text-sm text-slate-500">{sec.subtitle}</p>}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {features.map((feat, idx) => {
                const Icon = FEATURE_ICONS[feat.icon] || ShieldCheck;
                return (
                  <div
                    key={idx}
                    className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition flex flex-col items-start space-y-3"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                      <Icon size={22} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{feat.title}</h3>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{feat.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      }

      // 3. Featured Categories
      case 'categories': {
        const displayedCategories = (content.limit && content.limit > 0 && content.limit !== 4)
          ? categories.slice(0, content.limit)
          : categories;
        const categoryGridCols = displayedCategories.length <= 3
          ? 'grid-cols-1 sm:grid-cols-3'
          : displayedCategories.length === 4
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5';

        return (
          <section key={sec._id || sec.id} className="container mx-auto px-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 sm:mb-8">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{sec.title}</h2>
                {sec.subtitle && <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{sec.subtitle}</p>}
              </div>
              <Link to="/products" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 group shrink-0 whitespace-nowrap self-start sm:self-auto">
                <span>All categories ({categories.length})</span>
                <ChevronRight size={16} className="transform group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className={`grid ${categoryGridCols} gap-4`}>
              {displayedCategories.map((cat) => (
                <Link
                  key={cat._id || cat.id}
                  to={`/products?category=${cat.slug}`}
                  className="group relative h-40 md:h-44 rounded-2xl overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 border border-slate-200/80 hover:-translate-y-1 block bg-slate-900"
                >
                  <img
                    src={cat.image || 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=600'}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-black/10 group-hover:from-slate-950 group-hover:via-slate-950/50 transition-colors duration-300" />
                  
                  {/* Top Badge */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex justify-between items-center pointer-events-none">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-black/50 backdrop-blur-md text-white/95 border border-white/15 shadow-xs">
                      {cat._count?.products !== undefined
                        ? `${cat._count.products} ${cat._count.products === 1 ? 'item' : 'items'}`
                        : 'Explore'}
                    </span>
                    <span className="w-6 h-6 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transform translate-x-1 group-hover:translate-x-0 transition-all duration-300">
                      <ArrowRight size={11} />
                    </span>
                  </div>

                  {/* Bottom Info */}
                  <div className="absolute bottom-0 inset-x-0 p-3 sm:p-3.5 flex flex-col justify-end">
                    <h3 className="font-bold text-white text-xs sm:text-sm tracking-tight group-hover:text-indigo-200 transition-colors duration-200 line-clamp-1 drop-shadow-xs">
                      {cat.name}
                    </h3>
                    {cat.description && (
                      <p className="text-[11px] text-slate-300 line-clamp-1 mt-0.5 font-normal opacity-90 group-hover:opacity-100 transition-opacity">
                        {cat.description}
                      </p>
                    )}
                    <div className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-indigo-300 group-hover:text-white transition-colors duration-200">
                      <span>Shop Collection</span>
                      <ArrowRight size={11} className="transform group-hover:translate-x-0.5 transition-transform duration-200" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      }

      // 4. Featured Independent Shops
      case 'featured_shops': {
        const limit = content.limit || 4;
        const displayedShops = shops.slice(0, limit);

        return (
          <section key={sec._id || sec.id} className="container mx-auto px-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 sm:mb-8">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{sec.title}</h2>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap">
                    <ShieldCheck size={12} /> Verified
                  </span>
                </div>
                {sec.subtitle && <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{sec.subtitle}</p>}
              </div>
              <Link to="/shops" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 shrink-0 whitespace-nowrap self-start sm:self-auto">
                Browse all shops <ChevronRight size={16} />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {displayedShops.map((shop) => (
                <div
                  key={shop._id || shop.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between"
                >
                  <div className="h-32 w-full relative bg-slate-100">
                    <img
                      src={shop.banner}
                      alt={shop.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute -bottom-6 left-6 w-16 h-16 rounded-xl border-4 border-white overflow-hidden bg-white shadow-md">
                      <img src={shop.logo} alt={shop.name} className="w-full h-full object-cover" />
                    </div>
                  </div>

                  <div className="pt-8 p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-lg font-bold text-slate-900 hover:text-indigo-600 transition">
                            <Link to={`/shops/${shop.slug}`}>{shop.name}</Link>
                          </h3>
                          <div className="mt-1">
                            <RatingStars rating={shop.rating || 5} count={shop.reviewCount || 0} />
                          </div>
                        </div>
                        <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full font-medium">
                          {shop.productCount || 0} Products
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 mt-3 line-clamp-2">
                        {shop.description}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <div className="text-xs text-slate-500">
                        Free shipping over ₹{shop.shippingSettings?.freeShippingThreshold || 999}
                      </div>
                      <Link
                        to={`/shops/${shop.slug}`}
                        className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg transition flex items-center gap-1"
                      >
                        Visit Store <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      }

      // 5. Promotional Callout Banner
      case 'promo_banner': {
        const promoImg = content.imageUrl || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1600';
        const badge = content.badgeText || 'Special Offer';
        const discount = content.discountText || 'UP TO 40% OFF';
        const ctaText = content.ctaText || 'Claim Coupons';
        const ctaLink = content.ctaLink || '/coupons';

        return (
          <section key={sec._id || sec.id} className="container mx-auto px-4">
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white shadow-xl">
              <div className="absolute inset-0 opacity-25">
                <img src={promoImg} alt="Promo" className="w-full h-full object-cover" />
              </div>
              <div className="relative z-10 px-6 py-12 md:px-12 md:py-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="space-y-3 max-w-xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-bold">
                    <Tag size={13} /> {badge} • {discount}
                  </div>
                  <h2 className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-white leading-tight">
                    {sec.title}
                  </h2>
                  {sec.subtitle && (
                    <p className="text-xs md:text-sm text-indigo-200 leading-relaxed">
                      {sec.subtitle}
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  <Link
                    to={ctaLink}
                    className="px-6 py-3 bg-white text-indigo-900 hover:bg-indigo-50 font-bold text-xs md:text-sm rounded-xl shadow-lg flex items-center gap-2 transition"
                  >
                    <span>{ctaText}</span>
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        );
      }

      // 6. Featured Products Showcase
      case 'featured_products':
        return <DynamicProductShowcase key={sec._id || sec.id} sec={sec} fallbackProducts={featuredProducts} />;

      // 7. Custom Announcement / Text Block
      case 'custom_html': {
        return (
          <section key={sec._id || sec.id} className="container mx-auto px-4">
            <div className="bg-slate-50 border border-slate-200 rounded-3xl p-8 text-center space-y-2">
              <h2 className="text-xl font-bold text-slate-900">{sec.title}</h2>
              {sec.subtitle && <p className="text-xs text-slate-500">{sec.subtitle}</p>}
              {content.customText && (
                <p className="text-sm text-slate-700 max-w-2xl mx-auto pt-2">{content.customText}</p>
              )}
            </div>
          </section>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="space-y-16 pb-12">
      {sections.map(sec => renderSection(sec))}
    </div>
  );
};

export default HomePage;
