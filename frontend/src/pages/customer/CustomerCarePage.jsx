import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Headphones,
  PhoneCall,
  Mail,
  MessageSquare,
  Clock,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Send,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  FileQuestion,
  ExternalLink,
  Store,
  Truck,
  RotateCcw,
  CreditCard
} from 'lucide-react';

const CustomerCarePage = () => {
  const [activeFaq, setActiveFaq] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    orderId: '',
    category: 'order_status',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [ticketSubmitted, setTicketSubmitted] = useState(null);

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const handleTicketSubmit = (e) => {
    e.preventDefault();
    setSubmitting(true);

    // Simulate instant ticket generation
    setTimeout(() => {
      const ticketId = 'TKT-' + Math.floor(100000 + Math.random() * 900000);
      setTicketSubmitted({
        id: ticketId,
        ...formData
      });
      setSubmitting(false);
      setFormData({
        name: '',
        email: '',
        phone: '',
        orderId: '',
        category: 'order_status',
        message: ''
      });
    }, 600);
  };

  const faqs = [
    {
      q: 'How do multi-shop orders work?',
      a: 'ShopOn allows you to add items from different independent sellers into one cart. When you check out, each shop fulfills and ships their items directly to you with their own tracking details.'
    },
    {
      q: 'How can I track my shipment?',
      a: 'Visit the "My Orders" page under your account menu. Each sub-order from each store has real-time status updates, courier details, and tracking numbers.'
    },
    {
      q: 'How do returns and refunds work across multiple sellers?',
      a: 'Each shop manages its own return approvals according to store policy. You can initiate a return or request assistance for a specific item from your Order Details page.'
    },
    {
      q: 'What if I need to cancel my order?',
      a: 'Orders can be cancelled before the seller marks them as packed or shipped. Navigate to your Order Details page and click "Cancel Order" if eligible.'
    },
    {
      q: 'How do I use seller coupon codes?',
      a: 'Explore the /coupons page to discover published discount codes. Copy any code and apply it in your shopping cart before proceeding to checkout.'
    },
    {
      q: 'How do I contact an individual store owner?',
      a: 'Every shop page displays the merchant\'s direct email and contact phone number. You can also contact our central 24/7 helpline for escalation.'
    }
  ];

  return (
    <div className="bg-slate-50 min-h-screen py-8 px-4">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-8 md:p-12 text-white shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 bottom-0 opacity-10 pointer-events-none flex items-center pr-12">
            <Headphones size={280} />
          </div>
          <div className="relative z-10 max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold backdrop-blur-xs">
              <Headphones size={14} /> 24/7 ShopOn Helpline
            </div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight">
              Customer Care & Support
            </h1>
            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
              We're here to help you with order tracking, store deliveries, returns, multi-shop checkouts, and seller inquiries. Connect with our dedicated support agents anytime.
            </p>
          </div>
        </div>

        {/* Quick Contact Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Toll Free Call */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-300 transition">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <PhoneCall size={24} />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Toll-Free Helpline</span>
              <div className="text-xl font-black text-slate-900 mt-0.5">1800-890-SHOP</div>
              <div className="text-xs text-slate-500 mt-1">Available 24 Hours / 7 Days a Week</div>
            </div>
            <a
              href="tel:18008907467"
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs text-center transition flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-200"
            >
              <PhoneCall size={14} /> Call Helpline Now
            </a>
          </div>

          {/* WhatsApp Support */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-300 transition">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <MessageSquare size={24} />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">WhatsApp Assistance</span>
              <div className="text-xl font-black text-slate-900 mt-0.5">+91 98765 43210</div>
              <div className="text-xs text-slate-500 mt-1">Instant chat support for order status</div>
            </div>
            <a
              href="https://wa.me/919876543210?text=Hello%20ShopOn%20Customer%20Support,%20I%20need%20help%20with%20my%20order"
              target="_blank"
              rel="noreferrer"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs text-center transition flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-200"
            >
              <MessageSquare size={14} /> Chat on WhatsApp
            </a>
          </div>

          {/* Official Email */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-300 transition">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Mail size={24} />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Email Support</span>
              <div className="text-xl font-black text-slate-900 mt-0.5">support@shopon.com</div>
              <div className="text-xs text-slate-500 mt-1">Typical response within 2 hours</div>
            </div>
            <a
              href="mailto:support@shopon.com?subject=ShopOn%20Customer%20Support%20Request"
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs text-center transition flex items-center justify-center gap-1.5"
            >
              <Mail size={14} /> Send Email Ticket
            </a>
          </div>
        </div>

        {/* Support Grid: Help Ticket Form & FAQs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Help Ticket Form */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileQuestion size={20} className="text-indigo-600" /> Submit a Support Ticket
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Our customer resolution desk will review and reply directly to your email.
              </p>
            </div>

            {ticketSubmitted ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-3 animate-in fade-in">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 size={28} />
                </div>
                <h3 className="text-base font-bold text-slate-900">Support Ticket Created!</h3>
                <div className="inline-block bg-white px-3.5 py-1.5 rounded-lg border border-emerald-200 font-mono font-bold text-xs text-emerald-700">
                  Ticket Reference: {ticketSubmitted.id}
                </div>
                <p className="text-xs text-slate-600 max-w-sm mx-auto">
                  Thank you, <span className="font-semibold">{ticketSubmitted.name}</span>. An agent has been assigned to your request and will contact you at <span className="font-semibold">{ticketSubmitted.email}</span> shortly.
                </p>
                <button
                  onClick={() => setTicketSubmitted(null)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  Submit Another Query
                </button>
              </div>
            ) : (
              <form onSubmit={handleTicketSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="name@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number (Optional)</label>
                    <input
                      type="text"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Order Number (If applicable)</label>
                    <input
                      type="text"
                      placeholder="e.g. ORD-202611-1042"
                      value={formData.orderId}
                      onChange={(e) => setFormData({ ...formData, orderId: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Topic / Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500 bg-white"
                  >
                    <option value="order_status">Order Status & Tracking</option>
                    <option value="delivery_delay">Delivery Assistance / Delay</option>
                    <option value="return_refund">Return or Refund Request</option>
                    <option value="payment_coupon">Payment & Coupon Code Assistance</option>
                    <option value="merchant_dispute">Merchant or Product Quality Concern</option>
                    <option value="seller_onboarding">Becoming a Seller / Merchant Support</option>
                    <option value="other">General Feedback / Other Inquiry</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Describe Your Issue *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Please provide details about your issue, order items, or question so we can assist you promptly..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-md shadow-indigo-100 cursor-pointer disabled:opacity-50"
                >
                  <Send size={15} />
                  {submitting ? 'Generating Ticket...' : 'Submit Support Ticket'}
                </button>
              </form>
            )}
          </div>

          {/* Frequently Asked Questions */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <HelpCircle size={18} className="text-indigo-600" /> Frequently Asked Questions
              </h2>
              <div className="space-y-2">
                {faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="border border-slate-200 rounded-2xl overflow-hidden transition"
                  >
                    <button
                      onClick={() => toggleFaq(idx)}
                      className="w-full p-3.5 text-left text-xs font-semibold text-slate-800 flex items-center justify-between gap-2 hover:bg-slate-50 transition cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      {activeFaq === idx ? (
                        <ChevronUp size={15} className="text-indigo-600 shrink-0" />
                      ) : (
                        <ChevronDown size={15} className="text-slate-400 shrink-0" />
                      )}
                    </button>
                    {activeFaq === idx && (
                      <div className="p-3.5 pt-0 text-xs text-slate-500 border-t border-slate-100 bg-slate-50/50 leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Links Card */}
            <div className="bg-indigo-50/60 rounded-3xl p-6 border border-indigo-100 space-y-3 text-xs">
              <span className="font-bold text-indigo-950 uppercase tracking-wider text-[11px] block">
                Quick Self-Service Portals
              </span>
              <div className="space-y-2">
                <Link
                  to="/my-orders"
                  className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-indigo-100 hover:border-indigo-300 transition text-slate-800 font-semibold"
                >
                  <span className="flex items-center gap-2"><Truck size={15} className="text-indigo-600" /> Track My Orders</span>
                  <ExternalLink size={13} className="text-slate-400" />
                </Link>
                <Link
                  to="/coupons"
                  className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-indigo-100 hover:border-indigo-300 transition text-slate-800 font-semibold"
                >
                  <span className="flex items-center gap-2"><CreditCard size={15} className="text-amber-600" /> Active Discount Coupons</span>
                  <ExternalLink size={13} className="text-slate-400" />
                </Link>
                <Link
                  to="/newshopkeeper"
                  className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-indigo-100 hover:border-indigo-300 transition text-slate-800 font-semibold"
                >
                  <span className="flex items-center gap-2"><Store size={15} className="text-emerald-600" /> Become a Shop Seller</span>
                  <ExternalLink size={13} className="text-slate-400" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerCarePage;
