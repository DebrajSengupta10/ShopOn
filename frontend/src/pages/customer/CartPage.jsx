import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Store,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Tag,
  ShieldCheck,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useCart, useAuth } from '../../store/hooks';

const CartPage = () => {
  const { cart, loading, updateQuantity, removeItem, clearCart, applyCoupon, removeCoupon, coupon } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [couponCode, setCouponCode] = useState('');
  const [couponMsg, setCouponMsg] = useState({ text: '', type: '' });
  const [couponLoading, setCouponLoading] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    setCouponLoading(true);
    setCouponMsg({ text: '', type: '' });
    try {
      const res = await applyCoupon(couponCode.trim());
      setCouponMsg({ text: res.message || 'Coupon applied successfully!', type: 'success' });
    } catch (err) {
      setCouponMsg({
        text: err.response?.data?.message || 'Invalid or ineligible coupon code',
        type: 'error'
      });
    } finally {
      setCouponLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="max-w-md mx-auto bg-white p-8 rounded-3xl border border-slate-200 shadow-xs">
          <ShoppingBag size={48} className="mx-auto text-indigo-600 mb-4" />
          <h2 className="text-xl font-bold text-slate-800">Your Cart is Waiting</h2>
          <p className="text-xs text-slate-500 mt-2 mb-6">
            Sign in to access your saved multi-shop cart across devices.
          </p>
          <Link
            to="/login?redirect=/cart"
            className="w-full block py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition shadow-md shadow-indigo-100"
          >
            Sign In to View Cart
          </Link>
        </div>
      </div>
    );
  }

  if (loading && cart.items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500">Loading your shopping cart...</p>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="max-w-md mx-auto bg-white p-8 rounded-3xl border border-slate-200 shadow-xs">
          <ShoppingBag size={48} className="mx-auto text-slate-300 mb-4" />
          <h2 className="text-xl font-bold text-slate-800">Your Shopping Cart is Empty</h2>
          <p className="text-xs text-slate-500 mt-2 mb-6">
            Explore diverse independent shops and add electronics, clothing, and accessories to your cart.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-md"
          >
            Start Shopping <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    );
  }

  // Calculate discount if coupon applied
  const discountAmount = coupon ? (coupon.discountAmount || 0) : 0;
  const payableGrandTotal = Math.max(0, cart.grandTotal - discountAmount);

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">Multi-Shop Cart</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Items are organized by merchant. You complete checkout in a single unified payment.
          </p>
        </div>
        <button
          onClick={clearCart}
          className="text-xs font-semibold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer whitespace-nowrap self-start sm:self-auto shrink-0"
        >
          <Trash2 size={14} /> Clear entire cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column: Shop-Grouped Items */}
        <div className="lg:col-span-2 space-y-6">
          {cart.shopGroups?.map((group) => (
            <div
              key={group.shop.id}
              className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden"
            >
              {/* Shop Header */}
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                    {group.shop.logo ? (
                      <img src={group.shop.logo} alt={group.shop.name} className="w-full h-full object-cover" />
                    ) : (
                      <Store size={16} />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">
                      <Link to={`/shops/${group.shop.slug}`} className="hover:text-indigo-600 transition">
                        {group.shop.name}
                      </Link>
                    </h3>
                    <div className="text-[11px] text-slate-500">
                      {group.shippingFee === 0 ? (
                        <span className="text-emerald-600 font-semibold">Free Delivery Qualified</span>
                      ) : (
                        <span>Standard delivery: ₹{group.shippingFee} (Free above ₹{group.shop.shippingSettings?.freeShippingThreshold || 999})</span>
                      )}
                    </div>
                  </div>
                </div>

                <span className="text-xs font-semibold text-slate-600">
                  {group.items.length} item(s)
                </span>
              </div>

              {/* Items in this shop */}
              <div className="divide-y divide-slate-100 p-6 space-y-4">
                {group.items.map((item) => (
                  <div key={item._id} className="pt-4 first:pt-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-20 h-20 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                        <img
                          src={item.image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600'}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-bold text-sm text-slate-800 leading-snug">
                          {item.name}
                        </h4>
                        {item.variantName && (
                          <div className="text-xs text-indigo-600 font-medium">
                            Variant: {item.variantName}
                          </div>
                        )}
                        <div className="text-xs text-slate-400">
                          SKU: {item.sku}
                        </div>
                        <div className="text-sm font-black text-slate-900">
                          ₹{item.price.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {/* Quantity controls and delete */}
                    <div className="flex items-center gap-4 self-end sm:self-center">
                      <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50 overflow-hidden">
                        <button
                          onClick={() => updateQuantity(item._id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          className="px-2.5 py-1 text-slate-600 hover:bg-slate-200 disabled:opacity-30 transition cursor-pointer"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="px-3 py-1 text-xs font-bold text-slate-800">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item._id, item.quantity + 1)}
                          className="px-2.5 py-1 text-slate-600 hover:bg-slate-200 transition cursor-pointer"
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      <div className="text-sm font-extrabold text-slate-900 w-24 text-right">
                        ₹{(item.price * item.quantity).toLocaleString()}
                      </div>

                      <button
                        onClick={() => removeItem(item._id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                        title="Remove Item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Shop Sub-total Footer */}
              <div className="bg-slate-50/50 px-4 sm:px-6 py-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 text-xs text-slate-600 font-medium">
                <span>Shop Items Subtotal: ₹{group.subtotal.toLocaleString()}</span>
                <span>Shipping: {group.shippingFee === 0 ? 'FREE' : `₹${group.shippingFee}`} | Tax: ₹{group.tax.toLocaleString()}</span>
                <span className="font-bold text-slate-900">Shop Total: ₹{group.groupTotal.toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Right Column: Order Summary & Coupon */}
        <div className="lg:col-span-1 space-y-6 sticky top-24">
          {/* Coupon Box */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <Tag size={16} className="text-indigo-600" /> Have a Coupon or Voucher?
            </h3>

            {coupon ? (
              <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-emerald-800">{coupon.code} Applied</div>
                  <div className="text-[11px] text-emerald-600 font-medium">
                    Saving ₹{discountAmount.toLocaleString()} on this order
                  </div>
                </div>
                <button
                  onClick={removeCoupon}
                  className="text-xs text-rose-600 font-bold hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. WELCOME50, TECH500"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500 uppercase font-semibold"
                  />
                  <button
                    type="submit"
                    disabled={couponLoading || !couponCode}
                    className="px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl transition cursor-pointer disabled:opacity-50"
                  >
                    {couponLoading ? 'Checking...' : 'Apply'}
                  </button>
                </div>
                {couponMsg.text && (
                  <div
                    className={`text-xs p-2 rounded-lg ${
                      couponMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {couponMsg.text}
                  </div>
                )}
              </form>
            )}
          </div>

          {/* Consolidated Order Summary */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-3">
              Order Summary
            </h3>

            <div className="space-y-2.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span className="font-semibold text-slate-900">₹{cart.subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Shipping</span>
                <span className="font-semibold text-slate-900">
                  {cart.shippingFee === 0 ? <span className="text-emerald-600">FREE</span> : `₹${cart.shippingFee.toLocaleString()}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Applicable Taxes (18% GST)</span>
                <span className="font-semibold text-slate-900">₹{cart.tax.toLocaleString()}</span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Coupon Discount ({coupon.code})</span>
                  <span>- ₹{discountAmount.toLocaleString()}</span>
                </div>
              )}

              <div className="border-t border-slate-200 pt-3 flex justify-between text-base font-extrabold text-slate-900">
                <span>Grand Total</span>
                <span className="text-indigo-600">₹{payableGrandTotal.toLocaleString()}</span>
              </div>
            </div>

            <button
              onClick={() => navigate('/checkout')}
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 cursor-pointer"
            >
              Proceed to Checkout <ArrowRight size={16} />
            </button>

            <div className="text-[11px] text-slate-400 text-center flex items-center justify-center gap-1.5 pt-2">
              <ShieldCheck size={14} className="text-emerald-600" />
              <span>Safe 256-bit Encrypted Checkout</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;

