import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  CreditCard,
  Banknote,
  MapPin,
  CheckCircle2,
  Store,
  AlertCircle,
  Plus
} from 'lucide-react';
import { useCart, useAuth } from '../../store/hooks';
import api from '../../api/axios';
import { loadRazorpayScript } from '../../utils/loadRazorpay';

const CheckoutPage = () => {
  const { cart, coupon, clearCart } = useCart();
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  // Address selection
  const savedAddresses = user?.addresses || [];
  const getAddressId = (a) => a?._id || a?.id;
  const defaultAddress = savedAddresses.find(a => a.isDefault) || savedAddresses[0] || null;
  const [selectedAddressId, setSelectedAddressId] = useState(() => getAddressId(defaultAddress) || 'new');

  // New address form
  const [newAddress, setNewAddress] = useState({
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    phone: user?.phone || '',
    label: 'Home'
  });

  // Automatically select default address when savedAddresses load or update
  useEffect(() => {
    if (savedAddresses.length > 0) {
      const currentExists = savedAddresses.some(a => getAddressId(a) === selectedAddressId);
      if (!currentExists && selectedAddressId !== 'new') {
        const def = savedAddresses.find(a => a.isDefault) || savedAddresses[0];
        if (def) setSelectedAddressId(getAddressId(def));
      } else if (selectedAddressId === 'new' && !newAddress.street && !newAddress.city) {
        const def = savedAddresses.find(a => a.isDefault) || savedAddresses[0];
        if (def) setSelectedAddressId(getAddressId(def));
      }
    }
  }, [savedAddresses]);

  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [pendingOrderId, setPendingOrderId] = useState(null);
  const [pendingOrderNumber, setPendingOrderNumber] = useState('');

  if (cart.items.length === 0 && !pendingOrderId) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-800">Your cart is empty</h2>
        <p className="text-slate-500 mt-2 mb-6">Add items to your cart before proceeding to checkout.</p>
        <Link to="/products" className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-xs">
          Browse Products
        </Link>
      </div>
    );
  }

  const discountAmount = coupon ? (coupon.discountAmount || 0) : 0;
  const payableGrandTotal = Math.max(0, cart.grandTotal - discountAmount);

  // Helper to sanitize Indian contact numbers for Razorpay checkout
  const sanitizeContact = (phone) => {
    if (!phone) return '';
    const digits = String(phone).replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
  };

  const launchRazorpayModal = async (targetOrderId) => {
    const isLoaded = await loadRazorpayScript();
    if (!isLoaded) {
      setError('Could not initialize Razorpay SDK. Please check your internet connection or ad-blocker.');
      setSubmitting(false);
      return;
    }

    // Call backend API to create Razorpay Order with server-calculated amount
    const paymentOrderRes = await api.post('/payments/create-order', { orderId: targetOrderId });
    if (!paymentOrderRes.data.success) {
      throw new Error(paymentOrderRes.data.message || 'Failed to create payment order');
    }

    const paymentData = paymentOrderRes.data;
    setPendingOrderNumber(paymentData.orderNumber || '');

    const options = {
      key: paymentData.keyId,
      amount: paymentData.amount,
      currency: paymentData.currency || 'INR',
      name: 'ShopOn Marketplace',
      description: `Order #${paymentData.orderNumber} (Test Mode)`,
      order_id: paymentData.razorpayOrderId,
      prefill: {
        name: paymentData.customer?.name || user?.name || '',
        email: paymentData.customer?.email || user?.email || '',
        contact: sanitizeContact(paymentData.customer?.phone || user?.phone || '')
      },
      theme: {
        color: '#4f46e5'
      },
      modal: {
        ondismiss: async () => {
          setSubmitting(false);
          setError('Payment window closed before completion. Your products remain saved in your cart.');
          try {
            await api.post('/payments/fail', {
              orderId: targetOrderId,
              reason: 'Payment window closed before completion'
            });
          } catch {}
          navigate(`/orders/${targetOrderId}?payment_incomplete=true`);
        }
      },
      handler: async (response) => {
        try {
          setSubmitting(true);
          const verifyRes = await api.post('/payments/verify', {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            orderId: targetOrderId
          });

          if (verifyRes.data.success) {
            clearCart();
            navigate(`/orders/${targetOrderId}?success=true&payment_id=${response.razorpay_payment_id}`);
          } else {
            setError(verifyRes.data.message || 'Payment verification failed');
            navigate(`/orders/${targetOrderId}?payment_error=true`);
          }
        } catch (verifyErr) {
          setError(verifyErr.response?.data?.message || 'Payment verification encountered an issue');
          navigate(`/orders/${targetOrderId}?payment_error=true`);
        } finally {
          setSubmitting(false);
        }
      }
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', async function (resp) {
      console.error('[Razorpay Payment Failed]:', resp.error);
      setError(`Payment Failed: ${resp.error?.description || 'Transaction was declined.'}`);
      setSubmitting(false);
      try {
        await api.post('/payments/fail', {
          orderId: targetOrderId,
          razorpay_order_id: resp.error?.metadata?.order_id,
          reason: resp.error?.description || 'Transaction was declined.'
        });
      } catch {}
      navigate(`/orders/${targetOrderId}?payment_error=true`);
    });

    rzp.open();
    setSubmitting(false);
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');

    // If order was already created in PostgreSQL, directly re-launch payment modal
    if (pendingOrderId && paymentMethod === 'razorpay') {
      try {
        setSubmitting(true);
        await launchRazorpayModal(pendingOrderId);
      } catch (err) {
        setError(err.response?.data?.message || err.message || 'Failed to initialize payment.');
        setSubmitting(false);
      }
      return;
    }

    let finalAddress;

    if (selectedAddressId === 'new') {
      if (!newAddress.street || !newAddress.city || !newAddress.state || !newAddress.postalCode || !newAddress.phone) {
        setError('Please fill in all required shipping address fields.');
        return;
      }
      finalAddress = newAddress;

      // Also persist address to user's profile
      try {
        const addrRes = await api.post('/auth/addresses', newAddress);
        if (addrRes.data.success) {
          updateUser({ addresses: addrRes.data.addresses });
        }
      } catch (err) {
        console.error('Failed to save address to profile', err);
      }
    } else {
      const found = savedAddresses.find(a => getAddressId(a) === selectedAddressId);
      if (!found) {
        setError('Please select a valid shipping address.');
        return;
      }
      finalAddress = found;
    }

    try {
      setSubmitting(true);

      // 1. Create order in PostgreSQL
      const orderRes = await api.post('/orders', {
        shippingAddress: finalAddress,
        paymentMethod,
        couponCode: coupon?.code || null
      });

      if (!orderRes.data.success) {
        throw new Error(orderRes.data.message || 'Failed to initialize order');
      }

      const createdOrder = orderRes.data.order;
      const orderId = createdOrder._id || createdOrder.id;
      setPendingOrderId(orderId);
      setPendingOrderNumber(createdOrder.orderNumber || '');

      // 2. Handle Cash on Delivery (COD)
      if (paymentMethod === 'cod') {
        clearCart();
        navigate(`/orders/${orderId}?success=true`);
        return;
      }

      // 3. Handle Razorpay Online Payment
      if (paymentMethod === 'razorpay') {
        await launchRazorpayModal(orderId);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to place order. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 space-y-8 max-w-6xl">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">Multi-Shop Checkout</h1>
        <p className="text-xs text-slate-500 mt-1">
          One payment triggers independent shop sub-orders with dedicated merchant tracking.
        </p>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Address & Payment Selection */}
        <div className="lg:col-span-2 space-y-6">
          {/* Shipping Address Section */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-5">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-base border-b border-slate-100 pb-3">
              <MapPin size={18} className="text-indigo-600" />
              <h2>1. Delivery Address</h2>
            </div>

            {/* Saved Address Cards */}
            {savedAddresses.length > 0 && (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-slate-700">Choose from saved addresses:</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {savedAddresses.map((addr) => {
                    const addrId = getAddressId(addr);
                    const isSelected = selectedAddressId === addrId;
                    return (
                      <div
                        key={addrId}
                        onClick={() => setSelectedAddressId(addrId)}
                        className={`p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/50 shadow-xs ring-1 ring-indigo-600/20'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-slate-800">{addr.label || 'Home'}</span>
                              {addr.isDefault && (
                                <span className="bg-indigo-100 text-indigo-700 text-[10px] px-2 py-0.5 rounded-full font-bold">Default</span>
                              )}
                            </div>
                            <input
                              type="radio"
                              name="addressSelection"
                              checked={isSelected}
                              onChange={() => setSelectedAddressId(addrId)}
                              className="text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                            />
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">{addr.street}</p>
                          <p className="text-xs text-slate-600">{addr.city}, {addr.state} - {addr.postalCode}</p>
                          <p className="text-xs text-slate-500 mt-1">Phone: {addr.phone}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Option to enter a new address */}
            <div>
              <button
                type="button"
                onClick={() => setSelectedAddressId('new')}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg border flex items-center gap-1.5 cursor-pointer ${
                  selectedAddressId === 'new'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <Plus size={14} /> Deliver to a new address
              </button>
            </div>

            {selectedAddressId === 'new' && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 animate-fade-in">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address *</label>
                    <input
                      type="text"
                      required
                      placeholder="House / Flat No., Building, Street, Area"
                      value={newAddress.street}
                      onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Bengaluru, Mumbai, Delhi"
                      value={newAddress.city}
                      onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Karnataka, Maharashtra"
                      value={newAddress.state}
                      onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Postal / PIN Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 560001"
                      value={newAddress.postalCode}
                      onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. +91 98765 43210"
                      value={newAddress.phone}
                      onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Payment Method Section */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-base border-b border-slate-100 pb-3">
              <CreditCard size={18} className="text-indigo-600" />
              <h2>2. Payment Method</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label
                className={`p-4 rounded-2xl border-2 transition cursor-pointer flex items-center justify-between gap-3 ${
                  paymentMethod === 'razorpay'
                    ? 'border-indigo-600 bg-indigo-50/40 shadow-xs ring-1 ring-indigo-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold shrink-0">
                    <CreditCard size={20} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-xs text-slate-900">Razorpay Online Payment</span>
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold whitespace-nowrap shrink-0">
                        Test Mode
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">Cards, UPI, NetBanking, Wallets</div>
                  </div>
                </div>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="razorpay"
                  checked={paymentMethod === 'razorpay'}
                  onChange={() => setPaymentMethod('razorpay')}
                  className="text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer shrink-0"
                />
              </label>

              <label
                className={`p-4 rounded-2xl border-2 transition cursor-pointer flex items-center justify-between ${
                  paymentMethod === 'cod'
                    ? 'border-indigo-600 bg-indigo-50/40 shadow-xs ring-1 ring-indigo-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                    <Banknote size={20} />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900">Cash on Delivery (COD)</div>
                    <div className="text-[11px] text-slate-500">Pay when orders arrive at your doorstep</div>
                  </div>
                </div>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                />
              </label>
            </div>

            {/* Razorpay Sandbox Test Mode Instructions Helper */}
            {paymentMethod === 'razorpay' && (
              <div className="p-4 bg-indigo-50/70 border border-indigo-200/80 rounded-2xl text-xs space-y-2.5">
                <div className="flex items-center gap-2 font-bold text-indigo-950">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Razorpay Sandbox (Test Mode) Guidelines</span>
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  The checkout is configured in Razorpay Sandbox mode. You can test without real money using:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 bg-white rounded-xl border border-indigo-100 shadow-2xs space-y-1">
                    <span className="font-bold text-slate-800 flex items-center gap-1">💳 Test Card</span>
                    <div className="font-mono text-indigo-600 font-bold bg-indigo-50/50 px-1.5 py-0.5 rounded">4111 1111 1111 1111</div>
                    <div className="text-[10px] text-slate-500">Exp: Any future date (e.g. 12/30) | CVV: 123 | OTP: 123456</div>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-indigo-100 shadow-2xs space-y-1">
                    <span className="font-bold text-slate-800 flex items-center gap-1">⚡ NetBanking / UPI</span>
                    <div className="text-[11px] text-slate-600">
                      Choose any bank or UPI, then click <strong className="text-emerald-700 font-bold">"Success"</strong> on Razorpay's test gateway screen.
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Multi-shop Summary Review & Confirmation */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-3">
              Items to Purchase ({cart.totalItems})
            </h3>

            {/* Shop items breakdown */}
            <div className="space-y-4 max-h-72 overflow-y-auto pr-1 text-xs">
              {cart.shopGroups?.map((group) => (
                <div key={group.shop.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 space-y-2">
                  <div className="font-bold text-indigo-700 flex items-center gap-1.5">
                    <Store size={13} /> {group.shop.name}
                  </div>
                  <div className="space-y-1.5 text-slate-700">
                    {group.items.map((item) => (
                      <div key={item._id} className="flex justify-between items-center text-[11px]">
                        <span className="truncate max-w-[160px]">
                          {item.quantity}x {item.name} {item.variantName ? `(${item.variantName})` : ''}
                        </span>
                        <span className="font-bold">₹{(item.price * item.quantity).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-slate-200 pt-1 text-[11px] flex justify-between text-slate-500">
                    <span>Shipping: {group.shippingFee === 0 ? 'FREE' : `₹${group.shippingFee}`}</span>
                    <span className="font-semibold text-slate-800">Shop Total: ₹{group.groupTotal.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Financial calculation */}
            <div className="border-t border-slate-200 pt-3 space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal across shops</span>
                <span className="font-semibold text-slate-900">₹{cart.subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping Fee</span>
                <span className="font-semibold text-slate-900">
                  {cart.shippingFee === 0 ? <span className="text-emerald-600 font-bold">FREE</span> : `₹${cart.shippingFee.toLocaleString()}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tax (18% GST)</span>
                <span className="font-semibold text-slate-900">₹{cart.tax.toLocaleString()}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Discount ({coupon.code})</span>
                  <span>- ₹{discountAmount.toLocaleString()}</span>
                </div>
              )}
              <div className="border-t border-slate-200 pt-3 flex justify-between text-base font-extrabold text-slate-900">
                <span>Total Amount Due</span>
                <span className="text-indigo-600">₹{payableGrandTotal.toLocaleString()}</span>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle size={16} /> {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 size={18} />
              {submitting
                ? (paymentMethod === 'razorpay' ? 'Connecting to Razorpay...' : 'Creating Orders...')
                : pendingOrderId && paymentMethod === 'razorpay'
                  ? `Complete Payment for Order #${pendingOrderNumber} (₹${payableGrandTotal.toLocaleString()})`
                  : paymentMethod === 'razorpay'
                    ? `Pay with Razorpay (₹${payableGrandTotal.toLocaleString()})`
                    : 'Confirm & Place Order (COD)'}
            </button>

            <div className="text-[11px] text-slate-400 text-center flex items-center justify-center gap-1.5 pt-2">
              <ShieldCheck size={14} className="text-emerald-600" />
              <span>Orders split automatically per merchant</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CheckoutPage;

