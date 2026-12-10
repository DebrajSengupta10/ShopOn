import React from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  Package,
  Layers,
  ShoppingBag,
  Ticket,
  MessageSquare,
  ArrowLeft,
  LogOut,
  ShieldAlert,
  FolderTree
} from 'lucide-react';
import { useAuth } from '../../store/hooks';

const ShopAdminLayout = () => {
  const { user, logout, isShopAdmin, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  if (!user || !isShopAdmin) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white max-w-md p-6 rounded-2xl shadow-xl text-center">
          <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={26} />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Shop Admin Access Required</h2>
          <p className="text-sm text-slate-600 mb-6">
            You must be logged in as an authorized Shop Administrator to manage this storefront.
          </p>
          <div className="flex gap-3 justify-center">
            <Link
              to="/login"
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 transition"
            >
              Sign In
            </Link>
            <Link
              to="/"
              className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-300 transition"
            >
              Back to Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const shopName = user.shop?.name || 'My Shop';

  const navItems = [
    { to: '/shop/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/shop/profile', icon: Store, label: 'Shop Profile' },
    { to: '/shop/products', icon: Package, label: 'Products & Variants' },
    { to: '/shop/categories', icon: FolderTree, label: 'Global Categories' },
    { to: '/shop/inventory', icon: Layers, label: 'Inventory & Stock' },
    { to: '/shop/orders', icon: ShoppingBag, label: 'Shop Orders' },
    { to: '/shop/coupons', icon: Ticket, label: 'Shop Coupons' },
    { to: '/shop/reviews', icon: MessageSquare, label: 'Product Reviews' }
  ];

  return (
    <div className="h-screen w-screen flex bg-slate-100 text-slate-800 overflow-hidden">
      {/* Sidebar - Stays fixed on left */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 h-full border-r border-slate-800 z-20">
        {/* Shop Header */}
        <div className="p-5 border-b border-slate-800 flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold shrink-0 shadow-md">
            {user?.shop?.logo ? (
              <img src={user.shop.logo} alt={shopName} className="w-full h-full object-cover rounded-lg" />
            ) : (
              <Store size={22} />
            )}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-white text-sm truncate">{shopName}</div>
            <div className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">Independent Merchant</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/shop/dashboard'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`
              }
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Footer info */}
        <div className="p-4 border-t border-slate-800 space-y-2 shrink-0">
          {user?.shop?.slug && (
            <Link
              to={`/shops/${user.shop.slug}`}
              target="_blank"
              className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-emerald-400 hover:text-emerald-300 hover:bg-slate-800 rounded-lg transition"
            >
              <Store size={15} /> Preview Public Storefront ↗
            </Link>
          )}
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
          >
            <ArrowLeft size={16} /> Public Marketplace
          </Link>
          <div className="flex items-center justify-between p-2 rounded-lg bg-slate-800/60">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-xs shrink-0">
                {user?.name?.charAt(0) || 'S'}
              </div>
              <div className="truncate">
                <div className="text-xs font-semibold text-white truncate">{user?.name || 'Shop Admin'}</div>
                <div className="text-[10px] text-slate-400">Shop Admin</div>
              </div>
            </div>
            <button
              onClick={() => { logout(); navigate('/login'); }}
              className="text-slate-400 hover:text-rose-400 p-1.5 rounded-md hover:bg-slate-700 transition cursor-pointer"
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content - Header stays fixed on top, ONLY main scrolls */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between shrink-0 shadow-xs z-10">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{shopName}</h1>
            <p className="text-xs text-slate-500">Merchant Management Panel with Data Isolation</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
              Live & Accepting Orders
            </span>
          </div>
        </header>

        <main className="flex-1 p-8 overflow-y-auto custom-scrollbar">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default ShopAdminLayout;

