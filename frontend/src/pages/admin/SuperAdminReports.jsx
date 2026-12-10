import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, IndianRupee, Store, ShoppingBag } from 'lucide-react';
import api from '../../api/axios';

const SuperAdminReports = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        setLoading(true);
        const res = await api.get('/reports/sales');
        if (res.data.success) {
          setReport(res.data.report);
        }
      } catch (err) {
        console.error('Failed to load report data', err);
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);

  if (loading || !report) {
    return (
      <div className="py-20 text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-sm text-slate-500">Generating platform analytics report...</p>
      </div>
    );
  }

  const totals = report.totals || { totalRevenue: 0, totalOrders: 0, avgOrderValue: 0 };
  const shopSales = report.shopSales || [];
  const statusCounts = report.statusCounts || [];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-black text-slate-900">Analytics & Sales Reports</h2>
        <p className="text-xs text-slate-500 mt-0.5">Comprehensive platform performance, shop volume comparison, and order trends.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Validated Revenue</div>
            <div className="text-2xl font-black text-slate-900 mt-1">₹{totals.totalRevenue.toLocaleString()}</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
            <IndianRupee size={22} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Order Volume</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{totals.totalOrders}</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
            <ShoppingBag size={22} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500">Average Order Value (AOV)</div>
            <div className="text-2xl font-black text-slate-900 mt-1">₹{Math.round(totals.avgOrderValue || 0).toLocaleString()}</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
            <TrendingUp size={22} />
          </div>
        </div>
      </div>

      {/* Shop-Wise Comparison Report */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
        <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
          <Store size={18} className="text-indigo-600" />
          Shop-Wise Performance & Revenue Share
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                <th className="py-3 px-4">Merchant Store</th>
                <th className="py-3 px-4">Sub-orders Fulfilled</th>
                <th className="py-3 px-4">Total Revenue Generated</th>
                <th className="py-3 px-4">Share of Platform Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shopSales.map((item) => {
                const sharePercent = totals.totalRevenue > 0
                  ? Math.round((item.totalSales / totals.totalRevenue) * 100)
                  : 0;

                return (
                  <tr key={item.shopId} className="hover:bg-slate-50 transition">
                    <td className="py-4 px-4 font-bold text-slate-900 text-sm">
                      {item.shopName}
                    </td>
                    <td className="py-4 px-4 font-semibold text-slate-700">
                      {item.orderCount} orders
                    </td>
                    <td className="py-4 px-4 font-black text-indigo-700 text-sm">
                      ₹{item.totalSales.toLocaleString()}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-32 bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-indigo-600 h-2 rounded-full"
                            style={{ width: `${sharePercent}%` }}
                          ></div>
                        </div>
                        <span className="font-bold text-slate-700">{sharePercent}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Status Distribution */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
        <h3 className="font-bold text-base text-slate-900">Platform Order Status Distribution</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statusCounts.map((sc) => (
            <div key={sc._id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <span className="capitalize font-bold text-xs text-slate-600">{sc._id || 'Pending'}</span>
                <div className="text-xl font-black text-slate-900 mt-1">{sc.count}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SuperAdminReports;

