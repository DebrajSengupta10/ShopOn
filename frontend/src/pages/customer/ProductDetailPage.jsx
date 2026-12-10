import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Store,
  CheckCircle2,
  AlertCircle,
  Truck,
  RotateCcw,
  ShieldCheck,
  Star,
  Plus,
  Minus
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth, useCart } from '../../store/hooks';
import RatingStars from '../../components/common/RatingStars';

const ProductDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // Variant selection state
  const [selectedAttributes, setSelectedAttributes] = useState({});
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');
  const [addingToCart, setAddingToCart] = useState(false);

  // Review modal state
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setActionError('');
        setActionSuccess('');
        const res = await api.get(`/products/${slug}`);
        if (res.data.success) {
          const prod = res.data.product;
          setProduct(prod);
          setRelatedProducts(res.data.relatedProducts || []);
          setReviews(res.data.reviews || []);
          setSelectedImage(prod.images?.[0] || '');

          // If product has variants, pre-select the first variant's attributes
          if (prod.hasVariants && prod.variants && prod.variants.length > 0) {
            const firstActive = prod.variants.find(v => v.isActive && v.stock > 0) || prod.variants[0];
            const initialMap = {};
            firstActive.attributeValues.forEach(av => {
              initialMap[av.name] = av.value;
            });
            setSelectedAttributes(initialMap);
            setSelectedVariant(firstActive);
            if (firstActive.image) setSelectedImage(firstActive.image);
          } else {
            setSelectedVariant(null);
            setSelectedAttributes({});
          }
        }
      } catch (err) {
        console.error('Failed to load product details', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [slug]);

  // When selected attributes change, find matching variant
  const handleSelectAttribute = (attrName, value) => {
    const updated = { ...selectedAttributes, [attrName]: value };
    setSelectedAttributes(updated);

    if (product.hasVariants && product.variants) {
      // Find variant where all attributeValues match updated map
      const match = product.variants.find(v => {
        return v.attributeValues.every(av => updated[av.name] === av.value);
      });

      if (match) {
        setSelectedVariant(match);
        if (match.image) {
          setSelectedImage(match.image);
        }
      } else {
        setSelectedVariant(null);
      }
    }
  };

  const currentPrice = selectedVariant
    ? (selectedVariant.discountPrice > 0 ? selectedVariant.discountPrice : selectedVariant.price)
    : (product?.discountPrice > 0 ? product.discountPrice : product?.basePrice || 0);

  const regularPrice = selectedVariant ? selectedVariant.price : product?.basePrice || 0;
  const currentStock = selectedVariant ? selectedVariant.stock : product?.totalStock || 0;
  const currentSku = selectedVariant ? selectedVariant.sku : product?.sku || '';

  const shop = product?.shopId || product?.shop;
  const shopSlug = shop?.slug || shop?._id || shop?.id;
  const shopName = shop?.name || 'Authorized Merchant';
  const shopLogo = shop?.logo;

  const handleAddToCart = async (goToCheckout = false) => {
    if (!isAuthenticated) {
      navigate('/login?redirect=' + encodeURIComponent(window.location.pathname));
      return;
    }

    if (product.hasVariants && !selectedVariant) {
      setActionError('Please select all required product variants.');
      return;
    }

    if (currentStock <= 0) {
      setActionError('This variant is currently out of stock.');
      return;
    }

    try {
      setAddingToCart(true);
      setActionError('');
      await addToCart(product._id, selectedVariant ? selectedVariant._id : null, quantity);
      setActionSuccess('Added to cart successfully!');
      setTimeout(() => setActionSuccess(''), 3000);

      if (goToCheckout) {
        navigate('/checkout');
      }
    } catch (err) {
      setActionError(err.response?.data?.message || err.message || 'Failed to add item to cart');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewSubmitting(true);
    setReviewError('');

    try {
      const res = await api.post('/reviews', {
        productId: product._id,
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment
      });

      if (res.data.success) {
        setReviews([res.data.review, ...reviews]);
        setReviewModalOpen(false);
        setReviewComment('');
        setReviewTitle('');
        // Refresh product to update average rating
        const prodRes = await api.get(`/products/${slug}`);
        if (prodRes.data.success) setProduct(prodRes.data.product);
      }
    } catch (err) {
      setReviewError(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading || !product) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500">Loading product details...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-12">
      {/* Breadcrumb */}
      <div className="text-xs text-slate-500 flex items-center gap-2">
        <Link to="/" className="hover:text-indigo-600">Home</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-indigo-600">Products</Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold truncate max-w-xs">{product.name}</span>
      </div>

      {/* Main Product Box */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-xs grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Images Gallery */}
        <div className="space-y-4">
          <div className="h-96 md:h-[460px] rounded-2xl bg-slate-50 overflow-hidden border border-slate-200 flex items-center justify-center relative">
            <img
              src={selectedImage || product.images?.[0]}
              alt={product.name}
              className="w-full h-full object-contain"
            />
            {product.discountPrice > 0 && product.basePrice > product.discountPrice && (
              <span className="absolute top-4 left-4 bg-rose-600 text-white text-xs font-black px-3 py-1.5 rounded-xl shadow-lg tracking-wide flex items-center gap-1">
                <span>{product.discountPercent || Math.round(((product.basePrice - product.discountPrice) / product.basePrice) * 100)}% OFF</span>
              </span>
            )}
          </div>

          {/* Thumbnails */}
          {product.images && product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(img)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition shrink-0 cursor-pointer ${
                    selectedImage === img ? 'border-indigo-600 shadow-sm' : 'border-slate-200 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Details & Variant Picker */}
        <div className="space-y-6">
          <div>
            {/* Merchant shop badge - Sold by */}
            {shopSlug && (
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <Link
                  to={`/shops/${shopSlug}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold transition group shadow-2xs cursor-pointer"
                  title={`Visit ${shopName} storefront`}
                >
                  <Store size={14} className="text-indigo-600 group-hover:scale-110 transition-transform" />
                  <span>Sold by <strong className="underline underline-offset-2">{shopName}</strong></span>
                </Link>
                <span className="text-xs text-slate-400">SKU: {currentSku}</span>
              </div>
            )}

            <h1 className="text-2xl md:text-3xl font-black text-slate-900 leading-tight">
              {product.name}
            </h1>

            <div className="mt-2.5 flex items-center gap-4">
              <RatingStars rating={product.rating || 5} count={product.reviewCount || 0} size={18} />
              <span className="text-xs text-slate-400">|</span>
              <span className="text-xs font-medium text-slate-600">
                Brand: <strong className="text-slate-800">{product.brand || 'Original'}</strong>
              </span>
            </div>
          </div>

          {/* Pricing */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-4">
            <span className="text-3xl font-extrabold text-slate-900">
              ₹{currentPrice.toLocaleString()}
            </span>
            {regularPrice > currentPrice && (
              <span className="text-lg text-slate-400 line-through">
                ₹{regularPrice.toLocaleString()}
              </span>
            )}
            {regularPrice > currentPrice && (
              <span className="text-xs font-bold text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-full">
                {Math.round(((regularPrice - currentPrice) / regularPrice) * 100)}% OFF
              </span>
            )}
          </div>

          {/* Variant Selector Matrix */}
          {product.hasVariants && product.attributes && product.attributes.length > 0 && (
            <div className="space-y-4 pt-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Select Options
              </div>

              {product.attributes.map((attr) => (
                <div key={attr.name} className="space-y-2">
                  <div className="text-xs font-semibold text-slate-700">
                    {attr.name}: <span className="text-indigo-600">{selectedAttributes[attr.name] || 'Please choose'}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {attr.values.map((val) => {
                      const isSelected = selectedAttributes[attr.name] === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => handleSelectAttribute(attr.name, val)}
                          className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl border transition cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-400'
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Stock Availability */}
          <div className="flex items-center gap-2">
            {currentStock > 0 ? (
              <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <CheckCircle2 size={14} /> In Stock ({currentStock} available)
              </span>
            ) : (
              <span className="text-xs font-semibold text-rose-600 flex items-center gap-1.5 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                <AlertCircle size={14} /> Out of Stock
              </span>
            )}
          </div>

          {/* Quantity Selector & Purchase Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4">
              <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden bg-slate-50 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                  className="px-3 py-2 text-slate-600 hover:bg-slate-200 disabled:opacity-40 transition cursor-pointer"
                >
                  <Minus size={14} />
                </button>
                <span className="px-4 py-2 font-bold text-sm text-slate-800">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(currentStock, quantity + 1))}
                  disabled={quantity >= currentStock}
                  className="px-3 py-2 text-slate-600 hover:bg-slate-200 disabled:opacity-40 transition cursor-pointer"
                >
                  <Plus size={14} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleAddToCart(false)}
                disabled={currentStock <= 0 || addingToCart}
                className="flex-1 min-w-[150px] py-3 px-5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl transition flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50 cursor-pointer shadow-md"
              >
                <ShoppingBag size={18} /> {addingToCart ? 'Adding...' : 'Add to Cart'}
              </button>

              <button
                type="button"
                onClick={() => handleAddToCart(true)}
                disabled={currentStock <= 0 || addingToCart}
                className="w-full sm:w-auto py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition whitespace-nowrap disabled:opacity-50 cursor-pointer shadow-md shadow-indigo-200"
              >
                Buy Now
              </button>
            </div>

            {actionSuccess && (
              <div className="p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl border border-emerald-200 font-medium flex items-center gap-2 animate-fade-in">
                <CheckCircle2 size={16} /> {actionSuccess}
                <Link to="/cart" className="underline font-bold ml-auto">View Cart →</Link>
              </div>
            )}

            {actionError && (
              <div className="p-3 bg-rose-50 text-rose-800 text-xs rounded-xl border border-rose-200 font-medium flex items-center gap-2">
                <AlertCircle size={16} /> {actionError}
              </div>
            )}
          </div>

          {/* Trust Guarantees */}
          <div className="border-t border-slate-100 pt-5 grid grid-cols-2 gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Truck size={16} className="text-indigo-600" />
              <span>Free Delivery &gt; ₹{product.shopId?.shippingSettings?.freeShippingThreshold || 999}</span>
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw size={16} className="text-amber-500" />
              <span>Easy Return & Stock Restore</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-emerald-600" />
              <span>100% Verified Merchant</span>
            </div>
          </div>
        </div>
      </div>

      {/* Description & Specifications Tabs */}
      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-xs space-y-6">
        <h2 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-3">Product Description & Specs</h2>
        <div className="prose text-sm text-slate-600 leading-relaxed max-w-none">
          <p>{product.description}</p>
        </div>

        {(product.weight || product.dimensions) && (
          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 max-w-md gap-4 text-xs">
            {product.weight && (
              <div>
                <span className="text-slate-400 font-medium">Weight:</span>
                <span className="font-semibold text-slate-800 ml-2">{product.weight}</span>
              </div>
            )}
            {product.dimensions && (
              <div>
                <span className="text-slate-400 font-medium">Dimensions:</span>
                <span className="font-semibold text-slate-800 ml-2">{product.dimensions}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Customer Reviews & Feedback Section */}
      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Verified Customer Reviews</h2>
            <div className="mt-1">
              <RatingStars rating={product.rating || 5} count={reviews.length} size={18} />
            </div>
          </div>

          <button
            onClick={() => setReviewModalOpen(true)}
            className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl transition cursor-pointer"
          >
            Write a Review
          </button>
        </div>

        {reviews.length === 0 ? (
          <div className="text-center py-10 text-slate-500 text-xs">
            No reviews yet. Be the first verified customer to share feedback!
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((rev) => (
              <div key={rev._id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">
                      {rev.customerName?.charAt(0) || 'U'}
                    </span>
                    <span className="font-bold text-xs text-slate-800">{rev.customerName}</span>
                    <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">Verified Purchase</span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <RatingStars rating={rev.rating} showCount={false} size={14} />
                {rev.title && <div className="font-semibold text-xs text-slate-900">{rev.title}</div>}
                <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Modal */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Review This Product</h3>
            <p className="text-xs text-slate-500">
              Only verified purchasers who received this product can leave a verified rating.
            </p>

            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Your Rating</label>
                <div className="flex gap-2 text-amber-400 cursor-pointer">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setReviewRating(s)}
                      className="p-1 hover:scale-110 transition"
                    >
                      <Star size={24} className={s <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Headline (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Great quality and fast shipping"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Review Comments</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Tell other shoppers what you liked or experienced..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                ></textarea>
              </div>

              {reviewError && (
                <div className="text-xs text-rose-600 font-medium bg-rose-50 p-2 rounded-lg">
                  {reviewError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {reviewSubmitting ? 'Posting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetailPage;

