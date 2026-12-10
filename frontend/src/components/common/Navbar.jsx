import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Search,
  User,
  Store,
  LogOut,
  LayoutDashboard,
  ChevronDown,
  Ticket,
  Headphones,
  UserPlus
} from 'lucide-react';
import { useAuth, useCart } from '../../store/hooks';

const Navbar = () => {
  const { user, isAuthenticated, logout, isSuperAdmin, isShopAdmin } = useAuth();
  const { itemCount } = useCart();
  const [searchTerm, setSearchTerm] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownTimeoutRef = useRef(null);
  const dropdownContainerRef = useRef(null);
  const openedViaHoverRef = useRef(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (dropdownContainerRef.current && !dropdownContainerRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  const handleMouseEnter = () => {
    if (dropdownTimeoutRef.current) {
      clearTimeout(dropdownTimeoutRef.current);
    }
    if (!dropdownOpen) {
      openedViaHoverRef.current = true;
    }
    setDropdownOpen(true);
  };

  const handleMouseLeave = () => {
    openedViaHoverRef.current = false;
    dropdownTimeoutRef.current = setTimeout(() => {
      setDropdownOpen(false);
    }, 250);
  };

  const handleLoginClick = () => {
    if (!isAuthenticated) {
      setDropdownOpen(false);
      navigate('/login');
    } else if (openedViaHoverRef.current) {
      openedViaHoverRef.current = false;
      setDropdownOpen(true);
    } else {
      setDropdownOpen((prev) => !prev);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      {/* Main Nav */}
      <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-200">
            <Store size={22} />
          </div>
          <div>
            <span className="text-2xl font-black tracking-tight text-slate-900 group-hover:text-indigo-600 transition">
              Shop<span className="text-indigo-600">On</span>
            </span>
            <span className="block text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Multi-Shop Market</span>
          </div>
        </Link>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="flex-1 max-w-xl mx-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search products, electronics, clothing, brands, or SKUs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-300 rounded-full focus:outline-none focus:border-indigo-500 focus:bg-white transition"
            />
            <Search size={18} className="absolute left-3.5 top-2.5 text-slate-400" />
            <button
              type="submit"
              className="absolute right-1.5 top-1 px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-full transition"
            >
              Search
            </button>
          </div>
        </form>

        {/* Navigation Actions */}
        <div className="flex items-center gap-3 md:gap-4">
          {/* Cart Icon */}
          <Link
            to="/cart"
            className="relative p-2 text-slate-700 hover:text-indigo-600 transition hover:bg-slate-100 rounded-full"
            title="Shopping Cart"
          >
            <ShoppingBag size={22} />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-bold text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                {itemCount}
              </span>
            )}
          </Link>

          {/* Login Button with Hover & Click Dropdown */}
          <div
            ref={dropdownContainerRef}
            className="relative"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            <button
              onClick={handleLoginClick}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer border ${
                isAuthenticated
                  ? 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600 shadow-indigo-100'
              }`}
            >
              <User size={15} />
              <span>{isAuthenticated ? (user?.name?.split(' ')[0] || 'Account') : 'Login'}</span>
              <ChevronDown
                size={13}
                className={`transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {/* Dropdown Menu */}
            {dropdownOpen && (
              <div className="absolute right-0 mt-1 w-60 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                {/* User info header if logged in */}
                {isAuthenticated && user && (
                  <div className="px-4 py-2 border-b border-slate-100 bg-slate-50/70 rounded-t-2xl">
                    <div className="font-bold text-slate-900 text-xs truncate">{user?.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">{user?.email}</div>
                    <div className="mt-1">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {user?.role ? user.role.replace('_', ' ') : 'Customer'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Super Admin Shortcut if logged in */}
                {isAuthenticated && isSuperAdmin && (
                  <Link
                    to="/admin/dashboard"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 transition"
                  >
                    <LayoutDashboard size={15} />
                    <span>Super Admin Portal</span>
                  </Link>
                )}

                {/* Shop Admin Shortcut if logged in */}
                {isAuthenticated && isShopAdmin && (
                  <Link
                    to="/shop/dashboard"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-emerald-600 hover:bg-emerald-50 transition"
                  >
                    <Store size={15} />
                    <span>Shop Admin Dashboard</span>
                  </Link>
                )}

                {/* 1. My Profile */}
                <Link
                  to={isAuthenticated ? '/profile' : '/login?redirect=/profile'}
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center justify-between px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <User size={15} className="text-slate-400" /> My Profile
                  </span>
                  {!isAuthenticated && (
                    <span className="text-[10px] text-slate-400 font-normal">Login req.</span>
                  )}
                </Link>

                {/* 2. Order */}
                <Link
                  to={isAuthenticated ? '/my-orders' : '/login?redirect=/my-orders'}
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center justify-between px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <ShoppingBag size={15} className="text-slate-400" /> Order
                  </span>
                  {!isAuthenticated && (
                    <span className="text-[10px] text-slate-400 font-normal">Login req.</span>
                  )}
                </Link>

                {/* 3. Coupons */}
                <Link
                  to={isAuthenticated ? '/coupons' : '/login?redirect=/coupons'}
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center justify-between px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <Ticket size={15} className="text-amber-500" /> Coupons
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                    Deals
                  </span>
                </Link>

                {/* 4. Become a Seller (Only shown when not signed in) */}
                {!isAuthenticated && (
                  <Link
                    to="/newshopkeeper"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center justify-between px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition"
                  >
                    <span className="flex items-center gap-2.5 font-medium">
                      <Store size={15} className="text-emerald-600" /> Become a Seller
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Earn
                    </span>
                  </Link>
                )}

                {/* 5. Customer Care */}
                <Link
                  to="/customer-care"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center justify-between px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <Headphones size={15} className="text-indigo-500" /> Customer Care
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">Helpline</span>
                </Link>

                {/* 6. Register (Only shown when not signed in) */}
                {!isAuthenticated && (
                  <Link
                    to="/register"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 transition border-t border-slate-100"
                  >
                    <UserPlus size={15} />
                    <span>Register</span>
                  </Link>
                )}

                {/* Sign Out if authenticated */}
                {isAuthenticated && (
                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <button
                      onClick={() => {
                        logout();
                        setDropdownOpen(false);
                        navigate('/login');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    >
                      <LogOut size={15} /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
