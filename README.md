# ShopOn — Full-Stack Multi-Shop E-Commerce Platform

ShopOn is a full-stack, enterprise-grade multi-tenant e-commerce platform developed with **Node.js**, **Express.js**, **PostgreSQL** with **Prisma ORM**, and **React.js** (Vite + Tailwind CSS). It enables multiple independent merchant shops to operate autonomously under one centralized marketplace infrastructure.

---

## 🌟 Key Highlights & Architectural Features

1. **Three Distinct Portals & User Roles**:
   - **Customer Storefront**: Unified multi-store browsing, product attribute & variant selector, multi-shop grouped shopping cart, coupon application, single checkout, timeline order tracking, and verified reviews.
   - **Super Admin Portal**: Centralized administration, shop approvals & visibility management, global category tree, user management & role assignment, platform revenue reports, and global settings.
   - **Shop Admin Portal**: Strict merchant tenant isolation. Each shop admin manages only their shop's profile, categories, product variants, inventory, and assigned sub-orders.

2. **Relational PostgreSQL Database with Prisma ORM**:
   - Fully relational schema managed via Prisma (`schema.prisma`) with models: `User`, `Address`, `Shop`, `Category`, `Product`, `ProductCategory`, `ProductVariant`, `Cart`, `CartItem`, `Order`, `SubOrder`, `OrderItem`, `Coupon`, `Review`, `Setting`, `AuditLog`.
   - ACID-compliant transactions using `prisma.$transaction` for checkout, multi-shop order splitting, and stock management.

3. **Multi-Shop Single Checkout & Order Splitting**:
   - Customers add products from multiple shops into one persistent cart.
   - Checkout generates a **Parent Order** (`ORD-XXXX`) for consolidated billing and distinct **Shop Sub-Orders** (`ORD-XXXX-S1`, `ORD-XXXX-S2`) for each merchant.
   - Merchants can only view, process, pack, and ship their assigned sub-orders.

4. **Complex Product Variant Matrix**:
   - Supports multiple attributes per product (e.g., Size: S/M/L, Color: Black/White, Storage: 128GB/256GB).
   - Generates variant combinations with independent SKUs, pricing, discount prices, and stock quantities.
   - Real-time stock validation and automatic inventory deduction / restoration upon order cancellation.

5. **Interactive Swagger / OpenAPI Documentation**:
   - Live API specification accessible at `http://localhost:5000/api/docs`.

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js** v18+ (tested on Node v24)
- **PostgreSQL** v14+ (tested on PostgreSQL 18 on port 5432)

---

### Step 1: Backend Setup & Database Seeding

Open a terminal in `backend`:
```bash
cd backend
npm install
npx prisma db push   # Push Prisma schema to PostgreSQL database
npm run seed         # Populates complete demo database with demo shops, variants, orders, coupons
npm run dev          # Starts Express server on http://localhost:5000
```

Swagger API Docs will be available at:
👉 **[http://localhost:5000/api/docs](http://localhost:5000/api/docs)**

---

### Step 2: Frontend Setup

Open a second terminal in `frontend`:
```bash
cd frontend
npm install
npm run dev          # Starts Vite React application on http://localhost:5173
```

Access the customer portal at **[http://localhost:5173](http://localhost:5173)**.

---

## 🔑 Pre-Seeded Demo Credentials

Use any of the following accounts:

| Portal | Role | Email | Password | Assigned Shop |
|---|---|---|---|---|
| **Super Admin** | Platform Administrator | `admin@shopon.com` | `Admin@123` | *Platform-Wide Access* |
| **Shop Admin** | Merchant Administrator | `techadmin@shopon.com` | `Shop@123` | TechGalaxy Electronics |
| **Shop Admin** | Merchant Administrator | `fashionadmin@shopon.com` | `Shop@123` | UrbanStyle Apparel |
| **Customer** | End Customer | `customer@shopon.com` | `Customer@123` | *Universal Shopper* |

---

## 🧪 Automated Testing

Run the automated end-to-end integration test suite verifying multi-shop cart grouping, split checkout, and tenant isolation:
```bash
node backend/tests/e2e.test.js
node backend/tests/verify_all_roles.js
```
