import React, { useState, useEffect } from 'react';
import {
  LayoutTemplate,
  Plus,
  Trash2,
  Edit,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Layers,
  Image as ImageIcon,
  Tag,
  Store,
  ShoppingBag,
  FolderTree,
  Radio,
  ExternalLink,
  X
} from 'lucide-react';
import api from '../../api/axios';

const SECTION_TYPE_META = {
  hero_banner: {
    label: 'Hero Banner',
    icon: Sparkles,
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    description: 'Full-width top hero showcase with background image, badge, and dual CTA buttons'
  },
  features_grid: {
    label: 'Features & Trust Grid',
    icon: Layers,
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    description: 'Value proposition badges highlighting verified shops, unified cart, tracking & support'
  },
  categories: {
    label: 'Categories Showcase',
    icon: FolderTree,
    badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
    description: 'Grid of platform-wide curated categories with product counts and images'
  },
  featured_shops: {
    label: 'Independent Shops',
    icon: Store,
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    description: 'Spotlight on verified merchant stores with ratings, banners, and store links'
  },
  promo_banner: {
    label: 'Promotional Callout Banner',
    icon: Tag,
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    description: 'Highlight sales events, discount coupons, or special offers with a call-to-action'
  },
  featured_products: {
    label: 'Products Showcase',
    icon: ShoppingBag,
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    description: 'Dynamic product feed filtered by featured, trending, or latest stock'
  },
  custom_html: {
    label: 'Custom Announcement Block',
    icon: Radio,
    badgeColor: 'bg-slate-50 text-slate-700 border-slate-200',
    description: 'Rich text or custom message banner'
  }
};

const SuperAdminSections = () => {
  const [sections, setSections] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Form Data
  const defaultForm = {
    title: '',
    subtitle: '',
    type: 'hero_banner',
    sortOrder: 1,
    isActive: true,
    // Content fields
    badgeText: '',
    imageUrl: '',
    cta1Text: 'Explore Products',
    cta1Link: '/products',
    cta2Text: 'View Verified Shops',
    cta2Link: '/shops',
    discountText: '',
    ctaText: 'Learn More',
    ctaLink: '/products',
    limit: 8,
    category: '',
    sortBy: 'newest',
    productFilter: 'all',
    customText: ''
  };
  const [form, setForm] = useState(defaultForm);

  const fetchSections = async () => {
    try {
      setLoading(true);
      const res = await api.get('/sections/admin');
      if (res.data.success) {
        setSections(res.data.sections);
      }
    } catch (err) {
      console.error('Failed to load sections:', err);
      showMsg('Failed to load sections', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      if (res.data.success) {
        setCategories(res.data.categories || []);
      }
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  useEffect(() => {
    fetchSections();
    fetchCategories();
  }, []);

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: '', type: '' }), 4000);
  };

  const handleOpenCreateModal = () => {
    setEditingSection(null);
    setForm({
      ...defaultForm,
      sortOrder: sections.length + 1
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (sec) => {
    setEditingSection(sec);
    const content = sec.content || {};
    setForm({
      title: sec.title || '',
      subtitle: sec.subtitle || '',
      type: sec.type || 'hero_banner',
      sortOrder: sec.sortOrder || 1,
      isActive: sec.isActive !== undefined ? sec.isActive : true,
      badgeText: content.badgeText || '',
      imageUrl: content.imageUrl || '',
      cta1Text: content.cta1Text || 'Explore Products',
      cta1Link: content.cta1Link || '/products',
      cta2Text: content.cta2Text || 'View Verified Shops',
      cta2Link: content.cta2Link || '/shops',
      discountText: content.discountText || '',
      ctaText: content.ctaText || 'Learn More',
      ctaLink: content.ctaLink || '/products',
      limit: content.limit || 8,
      category: content.category || '',
      sortBy: content.sortBy || 'newest',
      productFilter: content.filter || 'all',
      customText: content.customText || ''
    });
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // Build content payload based on type
      let contentPayload = {};
      if (form.type === 'hero_banner') {
        contentPayload = {
          badgeText: form.badgeText,
          imageUrl: form.imageUrl,
          cta1Text: form.cta1Text,
          cta1Link: form.cta1Link,
          cta2Text: form.cta2Text,
          cta2Link: form.cta2Link
        };
      } else if (form.type === 'promo_banner') {
        contentPayload = {
          badgeText: form.badgeText,
          discountText: form.discountText,
          imageUrl: form.imageUrl,
          ctaText: form.ctaText,
          ctaLink: form.ctaLink
        };
      } else if (form.type === 'categories' || form.type === 'featured_shops') {
        contentPayload = {
          limit: Number(form.limit) || 4
        };
      } else if (form.type === 'featured_products') {
        contentPayload = {
          limit: Number(form.limit) || 8,
          category: form.category || '',
          sortBy: form.sortBy || 'newest',
          filter: form.productFilter
        };
      } else if (form.type === 'features_grid') {
        contentPayload = {
          features: [
            { title: 'Independent Verified Stores', desc: 'Direct merchant fulfillment & inventory', icon: 'ShieldCheck' },
            { title: 'Unified Single Checkout', desc: 'Combine products from multiple shops into one cart', icon: 'ShoppingBag' },
            { title: 'Live Telemetry & Tracking', desc: 'Instant real-time order status streamed via Socket.io', icon: 'Radio' },
            { title: 'Customer Care & Helpline', desc: 'Centralized support and immediate dispute resolution', icon: 'Headphones' }
          ]
        };
      } else if (form.type === 'custom_html') {
        contentPayload = {
          customText: form.customText
        };
      }

      const payload = {
        title: form.title,
        subtitle: form.subtitle,
        type: form.type,
        sortOrder: Number(form.sortOrder),
        isActive: form.isActive,
        content: contentPayload
      };

      if (editingSection) {
        const res = await api.put(`/sections/${editingSection._id || editingSection.id}`, payload);
        if (res.data.success) {
          showMsg(`Section "${form.title}" updated successfully!`);
          setIsModalOpen(false);
          fetchSections();
        }
      } else {
        const res = await api.post('/sections', payload);
        if (res.data.success) {
          showMsg(`Section "${form.title}" created successfully!`);
          setIsModalOpen(false);
          fetchSections();
        }
      }
    } catch (err) {
      console.error('Error saving section:', err);
      showMsg(err.response?.data?.message || 'Failed to save section', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Section Dynamically
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      const id = deleteTarget._id || deleteTarget.id;
      const res = await api.delete(`/sections/${id}`);
      if (res.data.success) {
        showMsg(`Section "${deleteTarget.title}" deleted successfully!`);
        setDeleteTarget(null);
        setSections(prev => prev.filter(s => (s._id || s.id) !== id));
      }
    } catch (err) {
      console.error('Failed to delete section:', err);
      showMsg(err.response?.data?.message || 'Failed to delete section', 'error');
    } finally {
      setDeleting(false);
    }
  };

  // Toggle Section Visibility Active/Inactive
  const handleToggleActive = async (sec) => {
    try {
      const id = sec._id || sec.id;
      const res = await api.patch(`/sections/${id}/toggle`);
      if (res.data.success) {
        setSections(prev =>
          prev.map(s => ((s._id || s.id) === id ? { ...s, isActive: res.data.section.isActive } : s))
        );
        showMsg(`Section ${res.data.section.isActive ? 'activated' : 'deactivated'}`);
      }
    } catch (err) {
      console.error('Failed to toggle section status:', err);
      showMsg('Failed to update status', 'error');
    }
  };

  // Reorder Move Up / Down
  const handleMoveOrder = async (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sections.length) return;

    const newSections = [...sections];
    const [moved] = newSections.splice(index, 1);
    newSections.splice(targetIndex, 0, moved);

    // Update sortOrder values
    const updatedWithOrders = newSections.map((sec, idx) => ({
      ...sec,
      sortOrder: idx + 1
    }));
    setSections(updatedWithOrders);

    try {
      await api.patch('/sections/reorder', {
        orders: updatedWithOrders.map(s => ({ id: s._id || s.id, sortOrder: s.sortOrder }))
      });
      showMsg('Sections reordered successfully');
    } catch (err) {
      console.error('Failed to reorder sections:', err);
      fetchSections();
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-black text-slate-900">Homepage Dynamic Sections</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              {sections.filter(s => s.isActive).length} Active / {sections.length} Total
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Create, reorder, customize, and delete sections displayed dynamically on the customer homepage.
          </p>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-2 transition cursor-pointer self-start sm:self-auto"
        >
          <Plus size={16} />
          Create New Section
        </button>
      </div>

      {/* Notification Banner */}
      {msg.text && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-medium flex items-center gap-2 shadow-xs ${
            msg.type === 'error'
              ? 'bg-rose-50 text-rose-800 border border-rose-200'
              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          {msg.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Sections List */}
      {loading ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-slate-200">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-xs text-slate-500 font-medium">Loading dynamic sections...</p>
        </div>
      ) : sections.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
          <LayoutTemplate size={48} className="mx-auto text-slate-300" />
          <h3 className="text-base font-bold text-slate-800">No Homepage Sections Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Click the button below to create your first dynamic section for the homepage.
          </p>
          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-indigo-700 transition"
          >
            Create Section Now
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {sections.map((sec, index) => {
            const typeInfo = SECTION_TYPE_META[sec.type] || {
              label: sec.type,
              icon: LayoutTemplate,
              badgeColor: 'bg-slate-100 text-slate-700 border-slate-200'
            };
            const IconComponent = typeInfo.icon;
            const content = sec.content || {};

            return (
              <div
                key={sec._id || sec.id}
                className={`bg-white rounded-2xl border p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition shadow-2xs hover:shadow-sm ${
                  sec.isActive ? 'border-slate-200' : 'border-slate-200/60 bg-slate-50/60 opacity-80'
                }`}
              >
                {/* Left info & order controls */}
                <div className="flex items-start sm:items-center gap-3">
                  {/* Reorder Buttons */}
                  <div className="flex flex-col gap-1">
                    <button
                      disabled={index === 0}
                      onClick={() => handleMoveOrder(index, 'up')}
                      className="p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed transition"
                      title="Move Up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      disabled={index === sections.length - 1}
                      onClick={() => handleMoveOrder(index, 'down')}
                      className="p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed transition"
                      title="Move Down"
                    >
                      <ArrowDown size={14} />
                    </button>
                  </div>

                  {/* Order Rank Badge */}
                  <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 font-mono text-xs font-bold text-slate-600 flex items-center justify-center shrink-0">
                    #{sec.sortOrder || index + 1}
                  </div>

                  {/* Section Details */}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${typeInfo.badgeColor}`}
                      >
                        <IconComponent size={12} />
                        {typeInfo.label}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900">{sec.title}</h4>
                      {!sec.isActive && (
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                          Draft / Inactive
                        </span>
                      )}
                    </div>

                    {sec.subtitle && (
                      <p className="text-xs text-slate-500 line-clamp-1">{sec.subtitle}</p>
                    )}

                    {/* Quick Metadata Snippet */}
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 pt-0.5">
                      {content.imageUrl && (
                        <span className="flex items-center gap-1 text-slate-500">
                          <ImageIcon size={12} /> Image Configured
                        </span>
                      )}
                      {content.cta1Text && (
                        <span className="flex items-center gap-1 text-slate-500">
                          <ExternalLink size={12} /> CTA: {content.cta1Text} ({content.cta1Link})
                        </span>
                      )}
                      {content.limit && (
                        <span className="text-slate-500">Display Limit: {content.limit} items</span>
                      )}
                      {sec.type === 'featured_products' && (
                        <>
                          <span className="text-slate-500">
                            Category: <strong className="text-slate-700">{content.category ? (categories.find(c => (c.slug === content.category || c.id === content.category || c._id === content.category))?.name || content.category) : 'All Categories'}</strong>
                          </span>
                          <span className="text-slate-500">
                            Sort by: <strong className="text-indigo-600 font-semibold">{
                              content.sortBy === 'price_asc' ? 'Price: Lower to Higher' :
                              content.sortBy === 'price_desc' ? 'Price: Higher to Lower' :
                              content.sortBy === 'newest' ? 'Newest Arrivals' :
                              content.sortBy === 'popularity' ? 'Popularity' :
                              content.sortBy === 'rating' ? 'Rating' : 'Newest Arrivals'
                            }</strong>
                          </span>
                        </>
                      )}
                      {content.discountText && (
                        <span className="font-semibold text-rose-600">{content.discountText}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Action buttons */}
                <div className="flex items-center justify-end gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                  {/* Visibility Toggle */}
                  <button
                    onClick={() => handleToggleActive(sec)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                      sec.isActive
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                    }`}
                    title={sec.isActive ? 'Hide from homepage' : 'Show on homepage'}
                  >
                    {sec.isActive ? <Eye size={13} /> : <EyeOff size={13} />}
                    <span>{sec.isActive ? 'Visible' : 'Hidden'}</span>
                  </button>

                  {/* Edit Button */}
                  <button
                    onClick={() => handleOpenEditModal(sec)}
                    className="p-2 text-slate-600 hover:text-indigo-600 bg-slate-50 hover:bg-indigo-50 border border-slate-200 rounded-xl transition cursor-pointer"
                    title="Edit Section Settings"
                  >
                    <Edit size={14} />
                  </button>

                  {/* Delete Button */}
                  <button
                    onClick={() => setDeleteTarget(sec)}
                    className="p-2 text-rose-600 hover:text-white bg-rose-50 hover:bg-rose-600 border border-rose-200 hover:border-rose-600 rounded-xl transition cursor-pointer shadow-2xs"
                    title="Delete Section Dynamically"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) setIsModalOpen(false);
          }}
        >
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl flex flex-col max-h-[90vh] overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header (Fixed at top) */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                  <LayoutTemplate size={20} />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 leading-tight">
                    {editingSection ? 'Edit Homepage Section' : 'Create New Homepage Section'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure layout parameters, copy, and linked assets.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body (Scrollable form) */}
            <form id="section-form" onSubmit={handleFormSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="px-6 py-5 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
                {/* Visual Type Selector Grid */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-800">
                      Section Component Type <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-indigo-600 font-semibold">
                      Selected: {SECTION_TYPE_META[form.type]?.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {Object.entries(SECTION_TYPE_META).map(([typeKey, meta]) => {
                      const Icon = meta.icon;
                      const isSelected = form.type === typeKey;
                      return (
                        <button
                          key={typeKey}
                          type="button"
                          onClick={() => setForm({ ...form, type: typeKey })}
                          className={`p-2.5 rounded-2xl border text-left transition flex flex-col items-start gap-1.5 cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-50/90 border-indigo-500 ring-2 ring-indigo-500/20 text-indigo-950 font-bold shadow-xs'
                              : 'bg-slate-50/70 border-slate-200 hover:border-slate-300 text-slate-600 hover:bg-white'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center transition ${
                              isSelected
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-white border border-slate-200 text-slate-500'
                            }`}
                          >
                            <Icon size={14} />
                          </div>
                          <span className="text-[11px] font-bold leading-tight">{meta.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] text-slate-600 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></div>
                    <span>{SECTION_TYPE_META[form.type]?.description}</span>
                  </div>
                </div>

                {/* Section Title & Subtitle */}
                <div className="grid grid-cols-1 gap-3.5 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Section Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Trending & Featured Products"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Subtitle / Tagline <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Hand-picked multi-vendor collections with unified checkout"
                      value={form.subtitle}
                      onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                    />
                  </div>
                </div>

                {/* PRODUCTS SHOWCASE CONFIGURATION */}
                {form.type === 'featured_products' && (
                  <div className="p-4 sm:p-5 bg-gradient-to-br from-indigo-50/80 via-white to-purple-50/40 rounded-2xl border border-indigo-200/90 shadow-xs space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-indigo-100">
                      <div className="flex items-center gap-2 text-indigo-950 font-extrabold text-xs">
                        <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                          <ShoppingBag size={13} />
                        </div>
                        <span>Products Showcase Settings</span>
                      </div>
                      <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100/70 px-2 py-0.5 rounded-full">
                        Products Only
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Target Category */}
                      <div>
                        <label className="block text-xs font-bold text-slate-800 mb-1">
                          Category
                        </label>
                        <select
                          value={form.category}
                          onChange={(e) => setForm({ ...form, category: e.target.value })}
                          className="w-full px-3 py-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium text-slate-800 shadow-2xs"
                        >
                          <option value="">All Categories (Platform-wide)</option>
                          {categories.map((cat) => (
                            <option key={cat._id || cat.id} value={cat.slug || cat.id}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                        <p className="text-[10px] text-slate-500 mt-1">
                          Filter showcase by specific catalog collection.
                        </p>
                      </div>

                      {/* Sort by */}
                      <div>
                        <label className="block text-xs font-bold text-slate-800 mb-1">
                          Sort by
                        </label>
                        <select
                          value={form.sortBy}
                          onChange={(e) => setForm({ ...form, sortBy: e.target.value })}
                          className="w-full px-3 py-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium text-slate-800 shadow-2xs"
                        >
                          <option value="price_asc">Price: Lower to Higher</option>
                          <option value="price_desc">Price: Higher to Lower</option>
                          <option value="newest">Newest Arrivals</option>
                          <option value="popularity">Popularity</option>
                          <option value="rating">Rating</option>
                        </select>
                        <p className="text-[10px] text-slate-500 mt-1">
                          Product ranking priority based on Discount Price.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Display Limit (Number of Items)
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="24"
                          value={form.limit}
                          onChange={(e) => setForm({ ...form, limit: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Product Scope Filter
                        </label>
                        <select
                          value={form.productFilter}
                          onChange={(e) => setForm({ ...form, productFilter: e.target.value })}
                          className="w-full px-3 py-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        >
                          <option value="all">All Catalog Products</option>
                          <option value="featured">Featured Picks Only (isFeatured)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* HERO BANNER & PROMO BANNER CONFIGURATION */}
                {(form.type === 'hero_banner' || form.type === 'promo_banner') && (
                  <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                    <div className="flex items-center gap-2 text-slate-800 font-bold text-xs pb-1 border-b border-slate-200">
                      <ImageIcon size={15} className="text-indigo-600" />
                      <span>Banner Creative & CTA Linkage</span>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Background Image URL</label>
                      <input
                        type="url"
                        placeholder="https://images.unsplash.com/photo-..."
                        value={form.imageUrl}
                        onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Badge Callout Tag</label>
                        <input
                          type="text"
                          placeholder="e.g. Grand Marketplace Launch"
                          value={form.badgeText}
                          onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                        />
                      </div>

                      {form.type === 'promo_banner' && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Discount Tag</label>
                          <input
                            type="text"
                            placeholder="e.g. UP TO 40% OFF"
                            value={form.discountText}
                            onChange={(e) => setForm({ ...form, discountText: e.target.value })}
                            className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                          />
                        </div>
                      )}
                    </div>

                    {form.type === 'hero_banner' ? (
                      <div className="space-y-3 pt-1">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Primary CTA Label</label>
                            <input
                              type="text"
                              value={form.cta1Text}
                              onChange={(e) => setForm({ ...form, cta1Text: e.target.value })}
                              className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Primary CTA Route</label>
                            <input
                              type="text"
                              value={form.cta1Link}
                              onChange={(e) => setForm({ ...form, cta1Link: e.target.value })}
                              className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl bg-white"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Secondary CTA Label</label>
                            <input
                              type="text"
                              value={form.cta2Text}
                              onChange={(e) => setForm({ ...form, cta2Text: e.target.value })}
                              className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Secondary CTA Route</label>
                            <input
                              type="text"
                              value={form.cta2Link}
                              onChange={(e) => setForm({ ...form, cta2Link: e.target.value })}
                              className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl bg-white"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Button Text</label>
                          <input
                            type="text"
                            value={form.ctaText}
                            onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                            className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Button Route</label>
                          <input
                            type="text"
                            value={form.ctaLink}
                            onChange={(e) => setForm({ ...form, ctaLink: e.target.value })}
                            className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl bg-white"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* CATEGORIES & SHOPS DISPLAY LIMIT */}
                {(form.type === 'categories' || form.type === 'featured_shops') && (
                  <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200">
                    <label className="block text-xs font-bold text-slate-800 mb-1">Display Limit (Number of Items)</label>
                    <input
                      type="number"
                      min="1"
                      max="24"
                      value={form.limit}
                      onChange={(e) => setForm({ ...form, limit: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      Controls maximum number of items shown on the storefront grid.
                    </p>
                  </div>
                )}

                {/* CUSTOM ANNOUNCEMENT MESSAGE */}
                {form.type === 'custom_html' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">Announcement Message</label>
                    <textarea
                      rows={3}
                      placeholder="Enter announcement text or promotional message"
                      value={form.customText}
                      onChange={(e) => setForm({ ...form, customText: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>
                )}

                {/* SORT ORDER & VISIBILITY TOGGLE */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">Display Order Rank</label>
                    <input
                      type="number"
                      min="1"
                      value={form.sortOrder}
                      onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">Position on the homepage (#1 appears at top).</p>
                  </div>

                  <div className="flex flex-col justify-start">
                    <label className="block text-xs font-bold text-slate-800 mb-1">Visibility Status</label>
                    <label className="flex items-center gap-3 p-2.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50 transition bg-white">
                      <input
                        type="checkbox"
                        id="isActive"
                        checked={form.isActive}
                        onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                        className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-800">
                          {form.isActive ? 'Published Live' : 'Draft / Hidden'}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {form.isActive ? 'Visible to all customers on homepage' : 'Hidden from storefront'}
                        </div>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Modal Footer (Fixed at bottom) */}
              <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0 bg-slate-50/80">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {submitting && (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  )}
                  <span>{submitting ? 'Saving...' : editingSection ? 'Update Section' : 'Create Section'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 size={24} />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">Delete Homepage Section</h3>
              <p className="text-xs text-slate-500">
                Are you sure you want to delete <span className="font-bold text-slate-800">"{deleteTarget.title}"</span>?
                This section will be immediately removed from the customer homepage dynamically.
              </p>
            </div>

            <div className="flex gap-3 justify-center pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteConfirm}
                className="px-5 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-sm transition cursor-pointer disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Yes, Delete Section'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminSections;
