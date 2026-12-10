import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Layers,
  ShoppingBag,
  IndianRupee,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Radio,
  RefreshCw
} from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import { useAuth } from '../../store/hooks';
import { useSocketDashboard } from '../../socket/useSocketDashboard';

const ShopAdminDashboard = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  const shopId = user?.shopId || user?.shop?.id || user?.shop?._id;

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const res = await api.get('/shops/admin/metrics');
      if (res.data.success) {
        setMetrics(res.data.metrics);
      }
    } catch (err) {
      console.error('Failed to load shop metrics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  // Handle live incoming telemetry from Socket.io main server
  const handleLiveShopMetrics = useCallback((liveMetrics) => {
    setMetrics(liveMetrics);
    setLoading(false);
  }, []);

  const { isConnected, lastLiveUpdate, requestRefresh } = useSocketDashboard({
    role: 'shop_admin',
    shopId,
    onUpdate: handleLiveShopMetrics
  });

  if (loading || !metrics) {
    return (
      <div className="py-20 text-center">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500 font-medium">Connecting to live store telemetry...</p>
      </div>
    );
  }

  const cards = [
    { label: 'Shop Net Sales', value: `₹${(metrics.totalSales || 0).toLocaleString()}`, icon: IndianRupee, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
    { label: 'Total Orders Received', value: metrics.totalOrders, icon: ShoppingBag, color: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
    { label: 'Catalog Products', value: metrics.totalProducts, icon: Package, color: 'text-blue-600 bg-blue-50 border-blue-100' },
    { label: 'Low Stock Warnings', value: metrics.lowStockCount, icon: AlertTriangle, color: 'text-rose-600 bg-rose-50 border-rose-100' }
  ];

  return (
    <div className="space-y-8">
      {/* Header with Live Socket.io Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Store Dashboard</h2>
          <p className="text-xs text-slate-500 mt-0.5">Isolated metrics and orders for your merchant shop.</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Socket.io Live Status Badge */}
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full border bg-white shadow-2xs text-xs">
            <span className="relative flex h-2.5 w-2.5">
              {isConnected && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              )}
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isConnected ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
            </span>
            <span className="font-semibold text-slate-700">
              {isConnected ? 'Socket.io Live' : 'Connecting to Server...'}
            </span>
            {lastLiveUpdate && (
              <span className="text-[10px] text-slate-400 pl-1 border-l border-slate-200">
                {new Date(lastLiveUpdate).toLocaleTimeString()}
              </span>
            )}
          </div>

          <button
            onClick={() => {
              requestRefresh();
              fetchMetrics();
            }}
            className="p-2 text-slate-500 hover:text-emerald-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition cursor-pointer shadow-2xs"
            title="Force refresh metrics"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c, i) => (
          <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between hover:shadow-md transition">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500">{c.label}</span>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${c.color}`}>
                <c.icon size={18} />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 tracking-tight">{c.value}</div>
          </div>
        ))}
      </div>

      {/* Orders Breakdown */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="font-bold text-sm text-slate-800 uppercase tracking-wider">Sub-orders Status Overview</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-100 flex items-center gap-3">
            <Clock className="text-amber-600" size={24} />
            <div>
              <div className="text-lg font-bold text-amber-900">{metrics.pendingOrders}</div>
              <div className="text-xs text-amber-700">Pending Acceptance</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-center gap-3">
            <Package className="text-blue-600" size={24} />
            <div>
              <div className="text-lg font-bold text-blue-900">{metrics.processingOrders}</div>
              <div className="text-xs text-blue-700">Processing / Packed</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 flex items-center gap-3">
            <CheckCircle2 className="text-emerald-600" size={24} />
            <div>
              <div className="text-lg font-bold text-emerald-900">{metrics.completedOrders}</div>
              <div className="text-xs text-emerald-700">Successfully Delivered</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-100 flex items-center gap-3">
            <XCircle className="text-rose-600" size={24} />
            <div>
              <div className="text-lg font-bold text-rose-900">{metrics.cancelledOrders}</div>
              <div className="text-xs text-rose-700">Cancelled Orders</div>
            </div>
          </div>
        </div>
      </div>

      {/* Low stock alerts and recent orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Low Stock Notifications */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-500" />
              Low Stock Warnings (Stock &le; 5)
            </h3>
            <Link to="/shop/inventory" className="text-xs text-emerald-600 font-semibold hover:underline">
              Inventory →
            </Link>
          </div>

          {metrics.lowStockProducts?.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">All product and variant inventory levels are healthy.</div>
          ) : (
            <div className="space-y-2">
              {metrics.lowStockProducts?.map((p) => (
                <div key={p._id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-800">{p.name}</div>
                    <div className="text-[11px] text-slate-400">SKU: {p.sku}</div>
                  </div>
                  <span className="font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-xs">
                    {p.totalStock} units left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Orders received by this shop */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900">Recent Shop Sub-Orders</h3>
            <Link to="/shop/orders" className="text-xs text-emerald-600 font-semibold hover:underline">
              All Orders →
            </Link>
          </div>

          {metrics.recentOrders?.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">No orders received yet.</div>
          ) : (
            <div className="space-y-2">
              {metrics.recentOrders?.map((ord) => (
                <div key={ord._id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-mono font-bold text-slate-800">{ord.subOrderNumber}</div>
                    <div className="text-[11px] text-slate-400">{ord.customerId?.name || 'Customer'}</div>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="font-bold text-slate-900">₹{ord.totalAmount.toLocaleString()}</div>
                    <Badge status={ord.status} text={ord.status} size="xs" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShopAdminDashboard;
