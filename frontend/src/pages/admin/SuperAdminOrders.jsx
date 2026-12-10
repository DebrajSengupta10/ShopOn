import React, { useState, useEffect } from 'react';
import { ShoppingBag, Search, Store, Eye, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';

const SuperAdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');

  const fetchOrders = async () => {
    try {
      setLoading(true);
      let url = `/orders/admin/all?`;
      if (statusFilter) url += `&status=${statusFilter}`;
      if (paymentFilter) url += `&paymentStatus=${paymentFilter}`;

      const res = await api.get(url);
      if (res.data.success) {
        setOrders(res.data.orders);
      }
    } catch (err) {
      console.error('Failed to load admin orders', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter, paymentFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Platform Orders</h2>
          <p className="text-xs text-slate-500 mt-0.5">Centralized visibility into consolidated parent purchases and merchant sub-orders.</p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none"
          >
            <option value="">All Fulfillment Statuses</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none"
          >
            <option value="">All Payment Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                <th className="py-3.5 px-6">Parent Order</th>
                <th className="py-3.5 px-4">Customer Details</th>
                <th className="py-3.5 px-4">Shops Involved</th>
                <th className="py-3.5 px-4">Grand Total</th>
                <th className="py-3.5 px-4">Payment</th>
                <th className="py-3.5 px-4">Order Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((ord) => (
                <tr key={ord._id} className="hover:bg-slate-50/60 transition">
                  <td className="py-4 px-6">
                    <div className="font-mono font-bold text-slate-900 text-sm">{ord.orderNumber}</div>
                    <div className="text-[11px] text-slate-400">
                      {new Date(ord.createdAt).toLocaleDateString()}
                    </div>
                  </td>

                  <td className="py-4 px-4">
                    <div className="font-semibold text-slate-800">{ord.customerName}</div>
                    <div className="text-[11px] text-slate-500">{ord.customerEmail}</div>
                  </td>

                  <td className="py-4 px-4">
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {ord.subOrders?.map((sub) => (
                        <span
                          key={sub._id}
                          className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold border border-indigo-100 flex items-center gap-1"
                        >
                          <Store size={10} /> {sub.shopId?.name || 'Shop'}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="py-4 px-4 font-black text-indigo-950 text-sm">
                    ₹{ord.grandTotal.toLocaleString()}
                  </td>

                  <td className="py-4 px-4">
                    <div className="capitalize font-semibold text-slate-800">{ord.paymentMethod.replace('_', ' ')}</div>
                    <Badge status={ord.paymentStatus} text={ord.paymentStatus} size="xs" />
                  </td>

                  <td className="py-4 px-4">
                    <Badge status={ord.overallStatus} text={ord.overallStatus} size="xs" />
                  </td>

                  <td className="py-4 px-6 text-right">
                    <Link
                      to={`/orders/${ord._id}`}
                      className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg text-xs transition inline-flex items-center gap-1"
                    >
                      <Eye size={13} /> View Order
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminOrders;

