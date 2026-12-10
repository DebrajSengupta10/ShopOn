import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, ArrowRight, Store, Calendar, CreditCard, ChevronRight, RefreshCw, Radio } from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../store/hooks';
import { useSocketDashboard } from '../../socket/useSocketDashboard';

const MyOrdersPage = () => {
  const { user } = useAuth();
  const userId = user?.id || user?._id;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async (showSpinner = false) => {
    try {
      if (showSpinner) setLoading(true);
      const res = await api.get('/orders/my-orders');
      if (res.data.success) {
        setOrders(res.data.orders);
      }
    } catch (err) {
      console.error('Failed to load orders', err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  const { isConnected, lastLiveUpdate, requestRefresh } = useSocketDashboard({
    role: 'customer',
    userId,
    onUpdate: () => {
      fetchOrders(false);
    }
  });

  useEffect(() => {
    fetchOrders(true);
  }, [fetchOrders]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500">Retrieving your order history...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">My Orders</h1>
          <p className="text-xs text-slate-500 mt-1">
            Track split sub-orders, download invoices, and monitor merchant shipments.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
            isConnected
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}>
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
            {isConnected ? 'Live Socket Sync' : 'Reconnecting...'}
          </span>
          <button
            onClick={() => fetchOrders(false)}
            className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            title="Refresh Orders"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center shadow-xs">
          <ShoppingBag size={48} className="mx-auto text-slate-300 mb-3" />
          <h2 className="text-lg font-bold text-slate-800">You haven't placed any orders yet</h2>
          <p className="text-xs text-slate-500 mt-1 mb-6">Explore our verified shops and start shopping!</p>
          <Link
            to="/products"
            className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden transition hover:shadow-md"
            >
              {/* Order Card Header */}
              <div className="bg-slate-50/70 p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <span className="text-slate-400 block font-medium">Order Number</span>
                    <span className="font-bold text-slate-900 text-sm">{order.orderNumber}</span>
                  </div>
                  <div className="hidden sm:block border-l border-slate-200 h-8"></div>
                  <div>
                    <span className="text-slate-400 block font-medium">Placed On</span>
                    <span className="font-semibold text-slate-800">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                  <div className="hidden sm:block border-l border-slate-200 h-8"></div>
                  <div>
                    <span className="text-slate-400 block font-medium">
                      {order.paymentStatus !== 'paid' && order.overallStatus !== 'cancelled' ? 'Amount Due' : 'Total Paid'}
                    </span>
                    <span className={`font-bold text-sm ${order.paymentStatus !== 'paid' && order.overallStatus !== 'cancelled' ? 'text-rose-600' : 'text-indigo-700'}`}>
                      ₹{order.grandTotal.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {order.paymentStatus !== 'paid' && order.overallStatus !== 'cancelled' ? (
                    <Badge status="incomplete_payment" text="Incomplete Payment" />
                  ) : (
                    <Badge status={order.overallStatus} text={order.overallStatus} />
                  )}
                  <Link
                    to={`/orders/${order._id}`}
                    className="px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white font-bold rounded-xl transition text-xs flex items-center gap-1.5"
                  >
                    View Details <ChevronRight size={14} />
                  </Link>
                </div>
              </div>

              {/* Sub-orders Preview */}
              <div className="p-5 space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Shop Sub-orders ({order.subOrders?.length || 0})
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {order.subOrders?.map((sub) => (
                    <div
                      key={sub._id}
                      className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-indigo-900 flex items-center gap-1.5">
                            <Store size={14} className="text-indigo-600" />
                            {sub.shopId?.name || 'Shop'}
                          </span>
                          <Badge status={sub.status} text={sub.status} size="xs" />
                        </div>

                        <div className="text-[11px] text-slate-500 font-mono">
                          {sub.subOrderNumber}
                        </div>

                        {/* Items list */}
                        <div className="space-y-1.5 pt-1">
                          {sub.items?.map((item, idx) => (
                            <div key={idx} className="text-xs text-slate-700 flex items-center justify-between">
                              <span className="truncate max-w-[200px]">
                                {item.quantity}x {item.name} {item.variantName ? `(${item.variantName})` : ''}
                              </span>
                              <span className="font-semibold text-slate-900">₹{item.subtotal.toLocaleString()}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {sub.shipment?.trackingNumber && (
                        <div className="mt-3 pt-2 border-t border-slate-200 text-[11px] text-slate-500">
                          Tracking: <strong className="text-slate-800">{sub.shipment.courier}</strong> #{sub.shipment.trackingNumber}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyOrdersPage;

