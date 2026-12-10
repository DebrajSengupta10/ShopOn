import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  Users,
  FolderTree,
  ShoppingBag,
  BarChart3,
  Settings,
  ArrowLeft,
  LogOut,
  ShieldAlert,
  LayoutTemplate,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../../store/hooks';

const SuperAdminLayout = () => {
  const { user, logout, isSuperAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!user || !isSuperAdmin) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white max-w-md p-6 rounded-2xl shadow-xl text-center">
          <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert size={26} />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Access Restricted</h2>
          <p className="text-sm text-slate-600 mb-6">
            You must be logged in as a Super Administrator to view this portal.
          </p>
          <div className="flex gap-3 justify-center">
            <Link
              to="/login"
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition"
            >
              Sign In as Admin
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

  const navItems = [
    { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/shops', icon: Store, label: 'Shop Management' },
    { to: '/admin/users', icon: Users, label: 'User Management' },
    { to: '/admin/categories', icon: FolderTree, label: 'Global Categories' },
    { to: '/admin/orders', icon: ShoppingBag, label: 'All Orders' },
    { to: '/admin/reports', icon: BarChart3, label: 'Analytics & Reports' },
    { to: '/admin/sections', icon: LayoutTemplate, label: 'Homepage Sections' },
    { to: '/admin/settings', icon: Settings, label: 'Platform Settings' }
  ];

  return (
    <div className="h-screen w-full flex bg-slate-100 text-slate-800 overflow-hidden relative">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-30 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar - Responsive drawer on mobile, fixed on desktop */}
      <aside
        className={`fixed inset-y-0 left-0 w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 h-full border-r border-slate-800 z-40 transform transition-transform duration-200 ease-out md:static md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold shrink-0">
              <Store size={20} />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-white text-base leading-tight truncate">ShopOn Central</div>
              <div className="text-[10px] text-indigo-400 font-semibold uppercase tracking-wider">Super Admin Portal</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden text-slate-400 hover:text-white p-1 rounded-lg"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/admin/dashboard'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`
              }
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User Card & Back */}
        <div className="p-4 border-t border-slate-800 space-y-2 shrink-0">
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
          >
            <ArrowLeft size={16} /> Visit Public Marketplace
          </Link>
          <div className="flex items-center justify-between p-2 rounded-lg bg-slate-800/60">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center font-bold text-xs shrink-0">
                SA
              </div>
              <div className="truncate">
                <div className="text-xs font-semibold text-white truncate">{user?.name || 'Super Admin'}</div>
                <div className="text-[10px] text-slate-400">Super Admin</div>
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

      {/* Main Content Area - Header stays fixed on top, ONLY main scrolls */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <header className="bg-white border-b border-slate-200 px-4 py-3 md:px-8 md:py-4 flex items-center justify-between gap-3 shrink-0 shadow-xs z-10">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 border border-slate-200 shrink-0"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <h1 className="text-base md:text-xl font-bold text-slate-900 truncate">Platform Administration</h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-[11px] md:text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium whitespace-nowrap">
              System Online
            </span>
            <span className="hidden md:inline-block text-xs text-slate-500">
              Database: PostgreSQL (Prisma)
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 overflow-y-auto custom-scrollbar">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default SuperAdminLayout;

