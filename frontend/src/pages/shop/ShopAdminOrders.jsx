import React, { useState, useEffect } from 'react';
import { ShoppingBag, Truck, CheckCircle2, Edit, AlertCircle, Search } from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';

const ShopAdminOrders = () => {
  const [subOrders, setSubOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSubOrder, setSelectedSubOrder] = useState(null);

  const [newStatus, setNewStatus] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [courier, setCourier] = useState('');
  const [comment, setComment] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchSubOrders = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/orders/shop/sub-orders${statusFilter ? `?status=${statusFilter}` : ''}`);
      if (res.data.success) {
        setSubOrders(res.data.subOrders);
      }
    } catch (err) {
      console.error('Failed to load shop sub-orders', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubOrders();
  }, [statusFilter]);

  const openStatusModal = (sub) => {
    setSelectedSubOrder(sub);
    setNewStatus(sub.status);
    setTrackingNumber(sub.shipment?.trackingNumber || '');
    setCourier(sub.shipment?.courier || '');
    setComment('');
    setModalOpen(true);
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedSubOrder) return;

    try {
      setUpdating(true);
      await api.put(`/orders/shop/sub-orders/${selectedSubOrder._id}/status`, {
        status: newStatus,
        trackingNumber,
        courier,
        comment
      });
      setModalOpen(false);
      fetchSubOrders();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update order status');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">Shop Orders & Fulfillment</h2>
          <p className="text-xs text-slate-500 mt-0.5">Manage only your store's assigned sub-orders with strict data isolation.</p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none"
        >
          <option value="">All Fulfillment Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="packed">Packed</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                <th className="py-3.5 px-6">Sub-Order Number</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Delivery City</th>
                <th className="py-3.5 px-4">Items</th>
                <th className="py-3.5 px-4">Shop Total</th>
                <th className="py-3.5 px-4">Fulfillment Status</th>
                <th className="py-3.5 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    Loading shop orders...
                  </td>
                </tr>
              ) : subOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-16 text-center">
                    <ShoppingBag size={36} className="mx-auto text-slate-300 mb-3" />
                    <div className="font-bold text-slate-800 text-sm">No Shop Orders Yet</div>
                    <p className="text-xs text-slate-500 mt-1">
                      {statusFilter ? `No orders with status "${statusFilter}" found.` : 'Orders placed for your store will appear here for fulfillment.'}
                    </p>
                  </td>
                </tr>
              ) : (
                subOrders.map((sub) => (
                <tr key={sub._id} className="hover:bg-slate-50/60 transition">
                  <td className="py-4 px-6">
                    <div className="font-mono font-bold text-slate-900">{sub.subOrderNumber}</div>
                    <div className="text-[11px] text-slate-400">
                      {new Date(sub.createdAt).toLocaleDateString()}
                    </div>
                  </td>

                  <td className="py-4 px-4">
                    <div className="font-semibold text-slate-800">{sub.customerId?.name || 'Customer'}</div>
                    <div className="text-[11px] text-slate-500">{sub.shippingAddress?.phone}</div>
                  </td>

                  <td className="py-4 px-4 text-slate-600">
                    {sub.shippingAddress?.city}, {sub.shippingAddress?.state}
                  </td>

                  <td className="py-4 px-4">
                    <div className="text-slate-800 font-medium max-w-xs truncate">
                      {sub.items?.map(it => `${it.quantity}x ${it.name}`).join(', ')}
                    </div>
                  </td>

                  <td className="py-4 px-4 font-black text-emerald-800 text-sm">
                    ₹{sub.totalAmount.toLocaleString()}
                  </td>

                  <td className="py-4 px-4">
                    <Badge status={sub.status} text={sub.status} size="xs" />
                  </td>

                  <td className="py-4 px-6 text-right">
                    <button
                      onClick={() => openStatusModal(sub)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition cursor-pointer whitespace-nowrap"
                    >
                      Update Status
                    </button>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Update Status Modal */}
      {modalOpen && selectedSubOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              Fulfill Order #{selectedSubOrder.subOrderNumber}
            </h3>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-1">
              <div><strong>Recipient:</strong> {selectedSubOrder.customerId?.name} ({selectedSubOrder.shippingAddress?.phone})</div>
              <div><strong>Address:</strong> {selectedSubOrder.shippingAddress?.street}, {selectedSubOrder.shippingAddress?.city}</div>
            </div>

            <form onSubmit={handleUpdateStatus} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Update Status *</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500 font-semibold"
                >
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="processing">Processing</option>
                  <option value="packed">Packed</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {(newStatus === 'shipped' || newStatus === 'delivered' || selectedSubOrder.shipment?.trackingNumber) && (
                <div className="space-y-3 p-3 rounded-2xl bg-indigo-50/50 border border-indigo-100">
                  <div className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                    <Truck size={14} /> Shipment Tracking Info
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Courier Partner</label>
                    <input
                      type="text"
                      placeholder="e.g. BlueDart, Delhivery, DTDC"
                      value={courier}
                      onChange={(e) => setCourier(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tracking Number / AWB</label>
                    <input
                      type="text"
                      placeholder="e.g. BLUEDART-88291039"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-white font-mono border border-slate-300 rounded-lg focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status Note / Customer Comment</label>
                <input
                  type="text"
                  placeholder="e.g. Package inspected and dispatched from local warehouse"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition cursor-pointer disabled:opacity-50"
                >
                  {updating ? 'Updating...' : 'Save Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShopAdminOrders;

