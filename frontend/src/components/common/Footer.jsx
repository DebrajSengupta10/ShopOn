import React from 'react';
import { Link } from 'react-router-dom';
import { Store, ShieldCheck, Truck, RotateCcw, Headphones } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-400 mt-20 border-t border-slate-800">
      {/* Value props */}
      <div className="border-b border-slate-800 py-8">
        <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-indigo-400 shrink-0">
              <Truck size={24} />
            </div>
            <div>
              <div className="font-semibold text-slate-200 text-sm">Unified Shipping</div>
              <div className="text-xs text-slate-500">Free delivery on orders above ₹999</div>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-emerald-400 shrink-0">
              <ShieldCheck size={24} />
            </div>
            <div>
              <div className="font-semibold text-slate-200 text-sm">Verified Shops</div>
              <div className="text-xs text-slate-500">Curated independent sellers</div>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-amber-400 shrink-0">
              <RotateCcw size={24} />
            </div>
            <div>
              <div className="font-semibold text-slate-200 text-sm">Hassle-Free Returns</div>
              <div className="text-xs text-slate-500">Instant inventory restoration</div>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-cyan-400 shrink-0">
              <Headphones size={24} />
            </div>
            <div>
              <div className="font-semibold text-slate-200 text-sm">Dedicated Support</div>
              <div className="text-xs text-slate-500">support@shopon.com</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main footer content */}
      <div className="container mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-5 gap-8">
        <div className="md:col-span-2 space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <Store size={18} />
            </div>
            <span className="text-xl font-black text-white">Shop<span className="text-indigo-400">On</span></span>
          </div>
          <p className="text-xs leading-relaxed max-w-sm text-slate-400">
            ShopOn connects conscious buyers directly to independent brand owners and specialized retailers. 
            Enjoy multi-store cart grouping, single checkout, and split shipment tracking.
          </p>
          <div className="text-xs text-slate-500">
            Technology Stack: Node.js, Express.js, PostgreSQL (Prisma), React.js & Redux Toolkit
          </div>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-3">Marketplace</h4>
          <ul className="space-y-2 text-xs">
            <li><Link to="/products" className="hover:text-indigo-400 transition">All Products</Link></li>
            <li><Link to="/shops" className="hover:text-indigo-400 transition">Explore Shops</Link></li>
            <li><Link to="/products?category=electronics" className="hover:text-indigo-400 transition">Electronics & Tech</Link></li>
            <li><Link to="/products?category=fashion" className="hover:text-indigo-400 transition">Fashion & Apparel</Link></li>
            <li><Link to="/coupons" className="text-amber-400 hover:text-amber-300 font-semibold transition flex items-center gap-1">🎟️ Store Coupons & Deals</Link></li>
            <li><Link to="/newshopkeeper" className="text-emerald-400 hover:text-emerald-300 font-semibold transition flex items-center gap-1">✨ Register New Shop</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-3">Customer Service</h4>
          <ul className="space-y-2 text-xs">
            <li><Link to="/customer-care" className="text-indigo-200 hover:text-white font-semibold transition flex items-center gap-1">📞 24/7 Helpline & Support</Link></li>
            <li><Link to="/my-orders" className="hover:text-indigo-400 transition">Track Orders</Link></li>
            <li><Link to="/cart" className="hover:text-indigo-400 transition">Shopping Cart</Link></li>
            <li><Link to="/profile" className="hover:text-indigo-400 transition">My Account</Link></li>
            <li>
              <a
                href={`${(import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '').replace(/\/api$/, '')}/api/docs`}
                target="_blank"
                rel="noreferrer"
                className="hover:text-indigo-400 transition"
              >
                Swagger API Docs
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold text-sm mb-3">Admin Portals</h4>
          <ul className="space-y-2 text-xs">
            <li><Link to="/admin/dashboard" className="hover:text-indigo-400 transition">Super Admin</Link></li>
            <li><Link to="/shop/dashboard" className="hover:text-indigo-400 transition">Shop Admin Portal</Link></li>
            <li><span className="text-slate-500">Multi-tenant Architecture</span></li>
            <li><span className="text-slate-500">Parent-Child Split Orders</span></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        © 2026 ShopOn Multi-Shop E-Commerce Platform. Developed as a Full-Stack Engineering Showcase.
      </div>
    </footer>
  );
};

export default Footer;

