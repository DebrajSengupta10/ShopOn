import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  Package,
  Truck,
  RotateCcw,
  Store,
  MapPin,
  CreditCard,
  Printer,
  AlertCircle,
  AlertTriangle,
  Clock,
  ChevronRight,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import { loadRazorpayScript } from '../../utils/loadRazorpay';
import { useCart } from '../../store/hooks';

const OrderDetailPage = () => {
  const { id } = useParams();
  const { clearCart } = useCart();
  const [searchParams] = useSearchParams();
  const isJustPlaced = searchParams.get('success') === 'true';

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelMessage, setCancelMessage] = useState('');
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/orders/${id}`);
      if (res.data.success) {
        setOrder(res.data.order);
      }
    } catch (err) {
      console.error('Failed to load order', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handlePayWithRazorpay = async () => {
    try {
      setPaymentLoading(true);
      setPaymentError('');

      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        setPaymentError('Could not load Razorpay SDK. Please check your internet connection.');
        setPaymentLoading(false);
        return;
      }

      const orderId = order._id || order.id;
      const res = await api.post('/payments/create-order', { orderId });
      if (!res.data.success) {
        throw new Error(res.data.message || 'Failed to initialize payment');
      }

      const pData = res.data;
      const options = {
        key: pData.keyId,
        amount: pData.amount,
        currency: pData.currency || 'INR',
        name: 'ShopOn Marketplace',
        description: `Order #${pData.orderNumber} (Test Mode)`,
        order_id: pData.razorpayOrderId,
        prefill: {
          name: pData.customer?.name || '',
          email: pData.customer?.email || '',
          contact: (pData.customer?.phone || '').replace(/\D/g, '').slice(-10)
        },
        theme: {
          color: '#4f46e5'
        },
        handler: async (response) => {
          try {
            setPaymentLoading(true);
            const verifyRes = await api.post('/payments/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId
            });

            if (verifyRes.data.success) {
              clearCart();
              fetchOrder();
            } else {
              setPaymentError(verifyRes.data.message || 'Verification failed');
            }
          } catch (err) {
            setPaymentError(err.response?.data?.message || 'Verification error');
          } finally {
            setPaymentLoading(false);
          }
        },
        modal: {
          ondismiss: async () => {
            setPaymentLoading(false);
            try {
              await api.post('/payments/fail', {
                orderId,
                reason: 'Customer closed payment window before completion'
              });
              fetchOrder();
            } catch {}
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async function (resp) {
        setPaymentError(`Payment failed: ${resp.error?.description || 'Transaction declined'}`);
        setPaymentLoading(false);
        try {
          await api.post('/payments/fail', {
            orderId,
            razorpay_order_id: resp.error?.metadata?.order_id,
            reason: resp.error?.description || 'Transaction declined'
          });
          fetchOrder();
        } catch {}
      });
      rzp.open();
      setPaymentLoading(false);
    } catch (err) {
      setPaymentError(err.response?.data?.message || err.message || 'Payment initiation error');
      setPaymentLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order? Item quantities will be restored to shop inventory immediately.')) {
      return;
    }

    try {
      setCancelLoading(true);
      const res = await api.put(`/orders/${id}/cancel`);
      if (res.data.success) {
        setCancelMessage('Order cancelled successfully. Stock has been restored.');
        fetchOrder();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500">Loading order tracking information...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-800">Order Not Found</h2>
        <Link to="/my-orders" className="text-xs text-indigo-600 font-bold hover:underline mt-2 inline-block">
          Return to My Orders
        </Link>
      </div>
    );
  }

  const steps = ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered'];

  const getStepIndex = (status) => {
    const idx = steps.indexOf(status?.toLowerCase());
    return idx >= 0 ? idx : 0;
  };

  return (
    <div className="container mx-auto px-4 py-8 space-y-8 max-w-5xl">
      {/* Just placed celebratory banner */}
      {isJustPlaced && order.paymentStatus === 'paid' && (
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-6 rounded-3xl shadow-lg flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-xs">
              <CheckCircle2 size={28} />
            </div>
            <div>
              <h2 className="text-xl font-extrabold">Order Placed Successfully!</h2>
              <p className="text-xs text-emerald-100 mt-0.5">
                Thank you! Your order #{order.orderNumber} has been verified and dispatched to individual shops.
              </p>
            </div>
          </div>
          <button
            onClick={() => window.print()}
            className="hidden sm:flex items-center gap-2 px-4 py-2 bg-white text-emerald-800 text-xs font-bold rounded-xl shadow-xs hover:bg-emerald-50 transition cursor-pointer"
          >
            <Printer size={15} /> Print Receipt
          </button>
        </div>
      )}

      {/* Incomplete Payment Alert Banner */}
      {order.paymentStatus !== 'paid' && order.overallStatus !== 'cancelled' && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 rounded-3xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5 animate-fade-in">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-800 flex items-center justify-center shrink-0">
              <AlertTriangle size={26} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-amber-950">Incomplete Payment</h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-200/90 text-amber-900 border border-amber-300 uppercase tracking-wide">
                  Action Required
                </span>
              </div>
              <p className="text-xs text-amber-900/80 mt-1 max-w-2xl leading-relaxed">
                This transaction was not completed or failed. <strong>Your products remain safely in your cart</strong>, and this order is awaiting payment confirmation. You can retry and complete payment below.
              </p>
            </div>
          </div>
          <button
            onClick={handlePayWithRazorpay}
            disabled={paymentLoading}
            className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl transition flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <CreditCard size={16} />
            {paymentLoading ? 'Connecting to Razorpay...' : `Pay ₹${order.grandTotal.toLocaleString()} with Razorpay`}
          </button>
        </div>
      )}

      {/* Order Overview Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-slate-900">Order #{order.orderNumber}</h1>
            {order.paymentStatus !== 'paid' && order.overallStatus !== 'cancelled' ? (
              <Badge status="incomplete_payment" text="Incomplete Payment" />
            ) : (
              <Badge status={order.overallStatus} text={order.overallStatus} />
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Placed on {new Date(order.createdAt).toLocaleString('en-IN')} | Payment Method: <strong className="capitalize">{order.paymentMethod.replace('_', ' ')}</strong> (
            {order.paymentStatus !== 'paid' ? (
              <span className="text-rose-600 font-bold">Incomplete Payment</span>
            ) : (
              <span className="text-emerald-600 font-bold">Paid</span>
            )}
            )
          </p>
        </div>

        <div className="flex items-center gap-3">
          {order.paymentStatus !== 'paid' && order.overallStatus !== 'cancelled' && (
            <button
              onClick={handlePayWithRazorpay}
              disabled={paymentLoading}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-md shadow-indigo-200 cursor-pointer disabled:opacity-50"
            >
              <CreditCard size={15} />
              {paymentLoading ? 'Connecting to Razorpay...' : `Pay ₹${order.grandTotal.toLocaleString()} with Razorpay`}
            </button>
          )}

          {order.overallStatus !== 'completed' && order.overallStatus !== 'cancelled' && (
            <button
              onClick={handleCancelOrder}
              disabled={cancelLoading}
              className="px-4 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold rounded-xl border border-rose-200 transition cursor-pointer disabled:opacity-50"
            >
              {cancelLoading ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}

          <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <Printer size={15} /> Invoice
          </button>
        </div>
      </div>

      {paymentError && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-center gap-2">
          <AlertCircle size={16} /> {paymentError}
        </div>
      )}

      {order.paymentStatus !== 'paid' && order.overallStatus !== 'cancelled' && (
        <div className="p-4 bg-indigo-50/70 border border-indigo-200/80 rounded-2xl text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold text-indigo-950">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Razorpay Sandbox (Test Mode) Guidelines</span>
          </div>
          <p className="text-slate-600 text-[11px]">
            To complete this test order: click <strong>"Pay with Razorpay"</strong> above and use test card <code className="font-mono text-indigo-600 font-bold bg-indigo-100/60 px-1 py-0.5 rounded">4111 1111 1111 1111</code> (Exp: any future date, CVV: 123) or select NetBanking / UPI and click <strong>"Success"</strong>.
          </p>
        </div>
      )}

      {cancelMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl flex items-center gap-2">
          <CheckCircle2 size={16} /> {cancelMessage}
        </div>
      )}

      {/* Independent Shop Sub-orders Tracking Cards */}
      <div className="space-y-6">
        <h2 className="text-lg font-bold text-slate-900">
          Shop Fulfillment & Sub-orders ({order.subOrders?.length || 0})
        </h2>

        {order.subOrders?.map((subOrder) => {
          const currentStep = getStepIndex(subOrder.status);
          const isCancelled = subOrder.status === 'cancelled';

          return (
            <div
              key={subOrder._id}
              className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden"
            >
              {/* Sub-order header */}
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
                    {subOrder.shopId?.logo ? (
                      <img src={subOrder.shopId.logo} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <Store size={18} />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">
                      {subOrder.shopId?.name}
                    </h3>
                    <div className="text-xs text-slate-500 font-mono">
                      Sub-order ID: {subOrder.subOrderNumber}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Badge status={subOrder.status} text={subOrder.status} />
                  <span className="font-extrabold text-sm text-slate-900">
                    ₹{subOrder.totalAmount.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Progress Stepper (Timeline) */}
              {!isCancelled ? (
                <div className="px-6 py-6 border-b border-slate-100 bg-white">
                  <div className="flex items-center justify-between relative">
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-slate-200 -z-0"></div>
                    <div
                      className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-indigo-600 transition-all duration-500 -z-0"
                      style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
                    ></div>

                    {steps.map((st, i) => {
                      const completed = i <= currentStep;
                      return (
                        <div key={st} className="flex flex-col items-center relative z-10">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition ${
                              completed ? 'bg-indigo-600 text-white shadow-md' : 'bg-white border-2 border-slate-300 text-slate-400'
                            }`}
                          >
                            {completed ? '✓' : i + 1}
                          </div>
                          <span className={`text-[10px] mt-1.5 capitalize font-semibold ${completed ? 'text-indigo-600' : 'text-slate-400'}`}>
                            {st}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Courier & Tracking Details */}
                  {subOrder.shipment?.trackingNumber && (
                    <div className="mt-6 p-3 bg-indigo-50/60 rounded-xl border border-indigo-100 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-indigo-950">
                        <Truck size={16} className="text-indigo-600" />
                        <span>
                          Shipped via <strong>{subOrder.shipment.courier || 'Express Courier'}</strong>
                        </span>
                      </div>
                      <div className="font-mono text-indigo-700 font-bold">
                        Tracking #{subOrder.shipment.trackingNumber}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 bg-rose-50 text-rose-700 text-xs font-semibold flex items-center gap-2 border-b border-rose-100">
                  <AlertCircle size={16} /> This shop sub-order was cancelled.
                </div>
              )}

              {/* Items in this sub-order */}
              <div className="p-6 space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Purchased Items ({subOrder.items?.length})
                </div>

                <div className="divide-y divide-slate-100">
                  {subOrder.items?.map((item, idx) => (
                    <div key={idx} className="py-3 first:pt-0 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <div className="font-bold text-xs text-slate-900">{item.name}</div>
                          {item.variantName && (
                            <div className="text-[11px] text-indigo-600">Option: {item.variantName}</div>
                          )}
                          <div className="text-[11px] text-slate-400">SKU: {item.sku}</div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-xs font-bold text-slate-900">
                          {item.quantity} x ₹{item.price.toLocaleString()}
                        </div>
                        <div className="text-xs font-black text-indigo-700">
                          ₹{item.subtotal.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-slate-100 pt-3 flex justify-between text-xs text-slate-600">
                  <span>Subtotal: ₹{subOrder.subtotal.toLocaleString()} | Tax: ₹{subOrder.tax.toLocaleString()} | Shipping: {subOrder.shippingFee === 0 ? 'FREE' : `₹${subOrder.shippingFee}`}</span>
                  <span className="font-bold text-slate-900">Total: ₹{subOrder.totalAmount.toLocaleString()}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Shipping Address and Payment Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900 border-b border-slate-100 pb-2">
            <MapPin size={16} className="text-indigo-600" />
            <h3>Delivery Address</h3>
          </div>
          <div className="text-xs text-slate-600 space-y-1">
            <div className="font-bold text-slate-800">{order.customerName}</div>
            <div>{order.shippingAddress?.street}</div>
            <div>{order.shippingAddress?.city}, {order.shippingAddress?.state} - {order.shippingAddress?.postalCode}</div>
            <div>{order.shippingAddress?.country || 'India'}</div>
            <div className="text-slate-500 pt-1">Phone: {order.shippingAddress?.phone}</div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900 border-b border-slate-100 pb-2">
            <CreditCard size={16} className="text-indigo-600" />
            <h3>Consolidated Payment Receipt</h3>
          </div>
          <div className="space-y-1.5 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>All Shops Item Subtotal</span>
              <span className="font-semibold text-slate-900">₹{order.totalAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Combined Shipping Charges</span>
              <span className="font-semibold text-slate-900">
                {order.shippingFee === 0 ? 'FREE' : `₹${order.shippingFee.toLocaleString()}`}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Taxes (18% GST)</span>
              <span className="font-semibold text-slate-900">₹{order.taxAmount.toLocaleString()}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 font-bold">
                <span>Coupon Discount</span>
                <span>- ₹{order.discountAmount.toLocaleString()}</span>
              </div>
            )}
            <div className="border-t border-slate-200 pt-2 flex justify-between font-extrabold text-sm text-slate-900">
              <span>{order.paymentStatus === 'paid' ? 'Total Paid' : 'Total Payable'}</span>
              <span className="text-indigo-600">₹{order.grandTotal.toLocaleString()}</span>
            </div>

            {order.paymentDetails?.razorpayPaymentId && (
              <div className="mt-3 pt-2 border-t border-dashed border-slate-200 text-[11px] text-slate-500 space-y-1">
                <div className="flex justify-between items-center">
                  <span>Razorpay Payment ID:</span>
                  <span className="font-mono font-bold text-slate-800">{order.paymentDetails.razorpayPaymentId}</span>
                </div>
                {order.paymentDetails.method && (
                  <div className="flex justify-between items-center">
                    <span>Payment Method:</span>
                    <span className="capitalize font-semibold text-slate-700">{order.paymentDetails.method}</span>
                  </div>
                )}
                {order.paymentDetails.paidAt && (
                  <div className="flex justify-between items-center">
                    <span>Confirmed At:</span>
                    <span>{new Date(order.paymentDetails.paidAt).toLocaleTimeString()}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;

