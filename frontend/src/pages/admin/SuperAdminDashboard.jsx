import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  Users,
  Package,
  ShoppingBag,
  IndianRupee,
  Clock,
  CheckCircle2,
  XCircle,
  TrendingUp,
  ArrowRight,
  Radio,
  RefreshCw
} from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import { useSocketDashboard } from '../../socket/useSocketDashboard';

const SuperAdminDashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const res = await api.get('/shops/admin/super-metrics');
      if (res.data.success) {
        setMetrics(res.data.metrics);
      }
    } catch (err) {
      console.error('Failed to load super metrics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  // Handle live incoming telemetry from Socket.io main server
  const handleLiveMetrics = useCallback((liveMetrics) => {
    setMetrics(liveMetrics);
    setLoading(false);
  }, []);

  const { isConnected, lastLiveUpdate, requestRefresh } = useSocketDashboard({
    role: 'super_admin',
    onUpdate: handleLiveMetrics
  });

  if (loading || !metrics) {
    return (
      <div className="py-20 text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500 font-medium">Connecting to live platform telemetry...</p>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Platform Revenue', value: `₹${(metrics.totalRevenue || 0).toLocaleString()}`, icon: IndianRupee, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
    { label: 'Total Orders', value: metrics.totalOrders, icon: ShoppingBag, color: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
    { label: 'Active Registered Shops', value: `${metrics.activeShops} / ${metrics.totalShops}`, icon: Store, color: 'text-purple-600 bg-purple-50 border-purple-100' },
    { label: 'Registered Customers', value: metrics.totalCustomers, icon: Users, color: 'text-blue-600 bg-blue-50 border-blue-100' },
    { label: 'Total Catalog Products', value: metrics.totalProducts, icon: Package, color: 'text-amber-600 bg-amber-50 border-amber-100' }
  ];

  return (
    <div className="space-y-8">
      {/* Header with Live Socket.io Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Executive Overview</h2>
          <p className="text-xs text-slate-500 mt-0.5">Real-time marketplace telemetry and multi-shop operations summary.</p>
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
              {isConnected ? 'Socket.io Live Server' : 'Connecting to Server...'}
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
            className="p-2 text-slate-500 hover:text-indigo-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition cursor-pointer shadow-2xs"
            title="Force refresh metrics"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* Stats KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card, idx) => (
          <div
            key={idx}
            className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between hover:shadow-md transition"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500">{card.label}</span>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${card.color}`}>
                <card.icon size={18} />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 tracking-tight">{card.value}</div>
          </div>
        ))}
      </div>

      {/* Order Status Breakdown */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="font-bold text-sm text-slate-800 uppercase tracking-wider">Order Status Distribution</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-100 flex items-center gap-3">
            <Clock className="text-amber-600" size={24} />
            <div>
              <div className="text-lg font-bold text-amber-900">{metrics.pendingOrders}</div>
              <div className="text-xs text-amber-700">Pending Orders</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-center gap-3">
            <TrendingUp className="text-blue-600" size={24} />
            <div>
              <div className="text-lg font-bold text-blue-900">{metrics.processingOrders}</div>
              <div className="text-xs text-blue-700">In Fulfillment</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 flex items-center gap-3">
            <CheckCircle2 className="text-emerald-600" size={24} />
            <div>
              <div className="text-lg font-bold text-emerald-900">{metrics.completedOrders}</div>
              <div className="text-xs text-emerald-700">Delivered Orders</div>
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

      {/* Recent Orders & Recent Shops Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900">Recent Platform Orders</h3>
            <Link to="/admin/orders" className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1">
              View all orders <ArrowRight size={14} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 font-semibold border-b border-slate-100 pb-2">
                  <th className="py-2.5">Order Number</th>
                  <th className="py-2.5">Customer</th>
                  <th className="py-2.5">Amount</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.recentOrders?.map((ord) => (
                  <tr key={ord._id} className="hover:bg-slate-50 transition">
                    <td className="py-3 font-mono font-bold text-slate-800">{ord.orderNumber}</td>
                    <td className="py-3 text-slate-600">{ord.customerName}</td>
                    <td className="py-3 font-bold text-slate-900">₹{ord.grandTotal.toLocaleString()}</td>
                    <td className="py-3"><Badge status={ord.overallStatus} text={ord.overallStatus} size="xs" /></td>
                    <td className="py-3 text-right">
                      <Link to={`/orders/${ord._id}`} className="text-indigo-600 font-semibold hover:underline">
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Registered Shops */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-sm text-slate-900">Registered Shops</h3>
            <Link to="/admin/shops" className="text-xs font-semibold text-indigo-600 hover:underline">
              Manage
            </Link>
          </div>

          <div className="space-y-3">
            {metrics.recentShops?.map((sh) => (
              <div key={sh._id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-200 overflow-hidden shrink-0">
                    <img src={sh.logo} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="truncate">
                    <div className="font-bold text-xs text-slate-900 truncate">{sh.name}</div>
                    <div className="text-[10px] text-slate-400">Total Sales: ₹{(sh.totalSales || 0).toLocaleString()}</div>
                  </div>
                </div>
                <Badge status={sh.status} text={sh.status} size="xs" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;
