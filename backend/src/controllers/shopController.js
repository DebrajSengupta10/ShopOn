const prisma = require('../config/prisma');
const { broadcastLiveMetrics } = require('../socket');

// @desc    Get all shops (filtered for public vs admin)
// @route   GET /api/shops
// @access  Public
const getShops = async (req, res, next) => {
  try {
    const { search, status, page = 1, limit = 50 } = req.query;
    const where = {};

    const isSuperAdmin = req.user?.role === 'super_admin';

    // Public / customers only see active & visible shops
    if (!isSuperAdmin) {
      where.status = 'active';
      where.isVisible = true;
    } else if (status) {
      // Super Admin can filter by status if explicitly specified
      where.status = status;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const [total, shops] = await Promise.all([
      prisma.shop.count({ where }),
      prisma.shop.findMany({
        where,
        include: {
          owner: { select: { id: true, name: true, email: true, phone: true } },
          assignedAdmins: { select: { id: true, name: true, email: true, phone: true } },
          _count: { select: { products: { where: { isActive: true } } } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take
      })
    ]);

    const formattedShops = shops.map(s => {
      const effectiveOwner = s.owner || (s.assignedAdmins && s.assignedAdmins.length > 0 ? s.assignedAdmins[0] : null);
      return {
        ...s,
        _id: s.id,
        ownerId: effectiveOwner ? { ...effectiveOwner, _id: effectiveOwner.id } : null,
        owner: effectiveOwner ? { ...effectiveOwner, _id: effectiveOwner.id } : null,
        productCount: s._count.products,
        shippingSettings: {
          flatRate: s.flatRate,
          freeShippingThreshold: s.freeShippingThreshold
        }
      };
    });

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / take),
      shops: formattedShops
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single shop by ID or Slug
// @route   GET /api/shops/:idOrSlug
// @access  Public
const getShopDetails = async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    let shop = await prisma.shop.findFirst({
      where: {
        OR: [
          { id: idOrSlug },
          { slug: idOrSlug.toLowerCase() }
        ]
      },
      include: {
        owner: { select: { id: true, name: true, email: true, phone: true } },
        _count: { select: { products: { where: { isActive: true } } } }
      }
    });

    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    const categories = await prisma.category.findMany({
      where: {
        OR: [
          { shopId: shop.id },
          { isGlobal: true }
        ],
        isActive: true
      },
      orderBy: { order: 'asc' }
    });

    const formattedShop = {
      ...shop,
      _id: shop.id,
      ownerId: shop.owner ? { ...shop.owner, _id: shop.owner.id } : null,
      productCount: shop._count.products,
      categories: categories.map(c => ({ ...c, _id: c.id })),
      shippingSettings: {
        flatRate: shop.flatRate,
        freeShippingThreshold: shop.freeShippingThreshold
      }
    };

    res.json({
      success: true,
      shop: formattedShop
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new shop
// @route   POST /api/shops
// @access  Private (Super Admin)
const createShop = async (req, res, next) => {
  try {
    const { name, description, logo, banner, email, phone, address, ownerId, shippingSettings } = req.body;

    if (!name || !email || !phone) {
      return res.status(400).json({ success: false, message: 'Shop name, email, and phone are required' });
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const existing = await prisma.shop.findUnique({ where: { slug } });
    if (existing) {
      return res.status(400).json({ success: false, message: 'A shop with this name or slug already exists' });
    }

    const shop = await prisma.shop.create({
      data: {
        name,
        slug,
        description: description || '',
        logo: logo || 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400',
        banner: banner || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200',
        email,
        phone,
        address: address || '',
        ownerId: ownerId || null,
        flatRate: shippingSettings?.flatRate !== undefined ? Number(shippingSettings.flatRate) : 40,
        freeShippingThreshold: shippingSettings?.freeShippingThreshold !== undefined ? Number(shippingSettings.freeShippingThreshold) : 999,
        status: req.body.status || 'active',
        isVisible: req.body.isVisible !== undefined ? Boolean(req.body.isVisible) : true
      }
    });

    if (ownerId) {
      await prisma.user.update({
        where: { id: ownerId },
        data: { shopId: shop.id, role: 'shop_admin' }
      });
    }

    res.status(201).json({
      success: true,
      message: 'Shop created successfully',
      shop: { ...shop, _id: shop.id }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Register a new merchant shop (self-service from /newshopkeeper)
// @route   POST /api/shops/merchant-register
// @access  Public / Optional Auth
const registerMerchantShop = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      address,
      description,
      logo,
      banner,
      flatRate = 40,
      freeShippingThreshold = 999,
      status = 'active',
      isVisible = true,
      adminName,
      adminEmail,
      adminPassword
    } = req.body;

    if (!name || !email || !phone) {
      return res.status(400).json({ success: false, message: 'Shop name, official email, and phone number are required' });
    }

    const bcrypt = require('bcryptjs');
    const generateToken = require('../utils/generateToken');

    const isRequesterSuperAdmin = req.user?.role === 'super_admin';
    const isRequesterCustomer = req.user?.role === 'customer';

    // The shopkeeper's login email
    const merchantEmail = (adminEmail || email).toLowerCase().trim();

    // Prevent Super Admin's account from being hijacked or assigned as a shop owner
    if (isRequesterSuperAdmin && req.user.email.toLowerCase() === merchantEmail) {
      return res.status(400).json({
        success: false,
        message: 'Super Administrator account cannot be assigned as a shopkeeper. Please specify a distinct merchant email address for the shopkeeper.'
      });
    }

    // Determine or create the merchant owner user
    let ownerUser = null;
    let newAdminToken = null;

    if (isRequesterCustomer && (!adminEmail || adminEmail.toLowerCase().trim() === req.user.email.toLowerCase())) {
      // Existing logged-in customer applying to become a shopkeeper
      ownerUser = await prisma.user.findUnique({ where: { id: req.user.id } });
      if (!ownerUser) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      const updateData = {
        role: 'shop_admin',
        phone: phone || ownerUser.phone,
        name: adminName || ownerUser.name
      };

      if (adminPassword && adminPassword.trim().length >= 6) {
        const salt = await bcrypt.genSalt(10);
        updateData.password = await bcrypt.hash(adminPassword.trim(), salt);
      }

      ownerUser = await prisma.user.update({
        where: { id: ownerUser.id },
        data: updateData
      });

      newAdminToken = generateToken(ownerUser.id);
    } else {
      // Unauthenticated visitor OR Super Admin creating a shop for a merchant
      let existingUser = await prisma.user.findUnique({ where: { email: merchantEmail } });

      if (existingUser) {
        if (existingUser.role === 'super_admin') {
          return res.status(400).json({
            success: false,
            message: 'This email belongs to the Super Administrator. Please use a distinct email address for the shopkeeper.'
          });
        }

        // Update existing user (e.g. promoting customer or updating credentials)
        const updateData = { role: 'shop_admin' };
        if (adminPassword && adminPassword.trim().length >= 6) {
          const salt = await bcrypt.genSalt(10);
          updateData.password = await bcrypt.hash(adminPassword.trim(), salt);
        }
        if (adminName) updateData.name = adminName;
        if (phone) updateData.phone = phone;

        ownerUser = await prisma.user.update({
          where: { id: existingUser.id },
          data: updateData
        });
      } else {
        // Create new shopkeeper user account
        if (!adminPassword || adminPassword.trim().length < 6) {
          return res.status(400).json({
            success: false,
            message: 'A shopkeeper password (at least 6 characters) is required to create the merchant account'
          });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(adminPassword.trim(), salt);

        ownerUser = await prisma.user.create({
          data: {
            name: adminName || `${name} Merchant`,
            email: merchantEmail,
            password: hashedPassword,
            phone: phone || '',
            role: 'shop_admin',
            status: 'active'
          }
        });
      }

      // If requester is a guest, issue login token for immediate session
      if (!req.user) {
        newAdminToken = generateToken(ownerUser.id);
      }
    }

    const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    let slug = baseSlug;
    const existingSlug = await prisma.shop.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
    }

    const finalStatus = isRequesterSuperAdmin ? (status || 'active') : 'pending';
    const finalIsVisible = isRequesterSuperAdmin ? (isVisible !== undefined ? Boolean(isVisible) : true) : false;

    // Create the shop
    const shop = await prisma.shop.create({
      data: {
        name,
        slug,
        email,
        phone,
        address: address || '',
        description: description || '',
        logo: logo || 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400',
        banner: banner || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200',
        flatRate: Number(flatRate) || 40,
        freeShippingThreshold: Number(freeShippingThreshold) || 999,
        status: finalStatus,
        isVisible: finalIsVisible,
        ownerId: ownerUser ? ownerUser.id : null
      }
    });

    // Link shopId to the merchant user (NEVER to super_admin!)
    if (ownerUser && ownerUser.role !== 'super_admin') {
      await prisma.user.update({
        where: { id: ownerUser.id },
        data: {
          shopId: shop.id
        }
      });
    }

    const responseUser = ownerUser
      ? {
          id: ownerUser.id,
          _id: ownerUser.id,
          name: ownerUser.name,
          email: ownerUser.email,
          role: ownerUser.role,
          shopId: shop.id
        }
      : null;

    res.status(201).json({
      success: true,
      message: 'Merchant shop and shopkeeper account registered successfully!',
      shop: {
        ...shop,
        _id: shop.id,
        shippingSettings: {
          flatRate: shop.flatRate,
          freeShippingThreshold: shop.freeShippingThreshold
        }
      },
      token: newAdminToken,
      user: responseUser
    });

    broadcastLiveMetrics({ shopIds: [shop.id] }).catch(err => console.error('[Socket Broadcast Error]:', err));
  } catch (error) {
    next(error);
  }
};

// @desc    Update shop details
// @route   PUT /api/shops/:id
// @access  Private (Super Admin)
const updateShop = async (req, res, next) => {
  try {
    const updateData = {};
    const allowed = ['name', 'description', 'logo', 'banner', 'email', 'phone', 'address', 'status', 'isVisible', 'ownerId'];

    allowed.forEach(field => {
      if (req.body[field] !== undefined) updateData[field] = req.body[field];
    });

    if (req.body.shippingSettings) {
      if (req.body.shippingSettings.flatRate !== undefined) {
        updateData.flatRate = Number(req.body.shippingSettings.flatRate);
      }
      if (req.body.shippingSettings.freeShippingThreshold !== undefined) {
        updateData.freeShippingThreshold = Number(req.body.shippingSettings.freeShippingThreshold);
      }
    }

    const shop = await prisma.shop.update({
      where: { id: req.params.id },
      data: updateData
    });

    if (req.body.ownerId) {
      await prisma.user.update({
        where: { id: req.body.ownerId },
        data: { shopId: shop.id, role: 'shop_admin' }
      });
    }

    res.json({
      success: true,
      message: 'Shop updated successfully',
      shop: {
        ...shop,
        _id: shop.id,
        shippingSettings: { flatRate: shop.flatRate, freeShippingThreshold: shop.freeShippingThreshold }
      }
    });

    broadcastLiveMetrics({ shopIds: [shop.id] }).catch(err => console.error('[Socket Broadcast Error]:', err));
  } catch (error) {
    next(error);
  }
};

// @desc    Get Shop Admin's own shop
// @route   GET /api/shops/admin/me
// @access  Private (Shop Admin)
const getMyShop = async (req, res, next) => {
  try {
    if (!req.user.shopId) {
      return res.status(404).json({ success: false, message: 'No shop associated with this administrator account' });
    }

    const shop = await prisma.shop.findUnique({
      where: { id: req.user.shopId }
    });

    if (!shop) {
      return res.status(404).json({ success: false, message: 'Shop not found' });
    }

    res.json({
      success: true,
      shop: {
        ...shop,
        _id: shop.id,
        shippingSettings: { flatRate: shop.flatRate, freeShippingThreshold: shop.freeShippingThreshold }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Shop Admin's own shop profile
// @route   PUT /api/shops/admin/me
// @access  Private (Shop Admin)
const updateMyShop = async (req, res, next) => {
  try {
    if (!req.user.shopId) {
      return res.status(404).json({ success: false, message: 'No shop associated with this administrator account' });
    }

    const updateData = {};
    const allowed = ['name', 'description', 'logo', 'banner', 'email', 'phone', 'address'];

    allowed.forEach(field => {
      if (req.body[field] !== undefined) updateData[field] = req.body[field];
    });

    if (req.body.shippingSettings) {
      if (req.body.shippingSettings.flatRate !== undefined) {
        updateData.flatRate = Number(req.body.shippingSettings.flatRate);
      }
      if (req.body.shippingSettings.freeShippingThreshold !== undefined) {
        updateData.freeShippingThreshold = Number(req.body.shippingSettings.freeShippingThreshold);
      }
    }

    const shop = await prisma.shop.update({
      where: { id: req.user.shopId },
      data: updateData
    });

    res.json({
      success: true,
      message: 'Shop profile updated successfully',
      shop: {
        ...shop,
        _id: shop.id,
        shippingSettings: { flatRate: shop.flatRate, freeShippingThreshold: shop.freeShippingThreshold }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get dashboard metrics for Shop Admin
// @route   GET /api/shops/admin/metrics
// @access  Private (Shop Admin)
const getShopMetrics = async (req, res, next) => {
  try {
    const shopId = req.user.shopId || req.user.shop?.id;
    if (!shopId) {
      return res.status(403).json({ success: false, message: 'Access denied: User is not assigned to a shop' });
    }

    const [
      totalProducts,
      totalCategories,
      totalOrders,
      pendingOrders,
      processingOrders,
      completedOrders,
      cancelledOrders,
      recentOrders,
      lowStockProducts,
      salesAgg
    ] = await Promise.all([
      prisma.product.count({ where: { shopId } }),
      prisma.category.count({ where: { shopId } }),
      prisma.subOrder.count({ where: { shopId } }),
      prisma.subOrder.count({ where: { shopId, status: 'pending' } }),
      prisma.subOrder.count({ where: { shopId, status: { in: ['confirmed', 'processing', 'packed'] } } }),
      prisma.subOrder.count({ where: { shopId, status: 'delivered' } }),
      prisma.subOrder.count({ where: { shopId, status: 'cancelled' } }),
      prisma.subOrder.findMany({
        where: { shopId },
        include: { customer: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5
      }),
      prisma.product.findMany({
        where: {
          shopId,
          totalStock: { lte: 5 }
        },
        take: 10
      }),
      prisma.subOrder.aggregate({
        where: { shopId, status: { not: 'cancelled' } },
        _sum: { totalAmount: true }
      })
    ]);

    const totalSales = salesAgg._sum.totalAmount || 0;

    const formattedRecentOrders = recentOrders.map(o => ({
      ...o,
      _id: o.id,
      customerId: o.customer ? { ...o.customer, _id: o.customer.id } : null
    }));

    const formattedLowStock = lowStockProducts.map(p => ({ ...p, _id: p.id }));

    res.json({
      success: true,
      metrics: {
        totalProducts,
        totalCategories,
        totalOrders,
        pendingOrders,
        processingOrders,
        completedOrders,
        cancelledOrders,
        totalSales,
        lowStockCount: formattedLowStock.length,
        lowStockProducts: formattedLowStock,
        recentOrders: formattedRecentOrders
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Super Admin platform dashboard metrics
// @route   GET /api/shops/admin/super-metrics
// @access  Private (Super Admin)
const getSuperAdminMetrics = async (req, res, next) => {
  try {
    const [
      totalShops,
      activeShops,
      totalCustomers,
      totalShopAdmins,
      totalProducts,
      totalOrders,
      pendingOrders,
      processingOrders,
      completedOrders,
      cancelledOrders,
      revenueAgg,
      recentOrders,
      recentShops
    ] = await Promise.all([
      prisma.shop.count(),
      prisma.shop.count({ where: { status: 'active' } }),
      prisma.user.count({ where: { role: 'customer' } }),
      prisma.user.count({ where: { role: 'shop_admin' } }),
      prisma.product.count(),
      prisma.order.count(),
      prisma.order.count({ where: { overallStatus: 'pending' } }),
      prisma.order.count({ where: { overallStatus: 'processing' } }),
      prisma.order.count({ where: { overallStatus: 'completed' } }),
      prisma.order.count({ where: { overallStatus: 'cancelled' } }),
      prisma.order.aggregate({
        where: { overallStatus: { not: 'cancelled' } },
        _sum: { grandTotal: true }
      }),
      prisma.order.findMany({
        include: { customer: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 6
      }),
      prisma.shop.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5
      })
    ]);

    const totalRevenue = revenueAgg._sum.grandTotal || 0;

    const formattedRecentOrders = recentOrders.map(o => ({
      ...o,
      _id: o.id,
      customerId: o.customer ? { ...o.customer, _id: o.customer.id } : null
    }));

    const formattedRecentShops = recentShops.map(s => ({ ...s, _id: s.id }));

    res.json({
      success: true,
      metrics: {
        totalShops,
        activeShops,
        totalCustomers,
        totalShopAdmins,
        totalProducts,
        totalOrders,
        pendingOrders,
        processingOrders,
        completedOrders,
        cancelledOrders,
        totalRevenue,
        recentOrders: formattedRecentOrders,
        recentShops: formattedRecentShops
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getShops,
  getShopDetails,
  createShop,
  updateShop,
  getMyShop,
  updateMyShop,
  getShopMetrics,
  getSuperAdminMetrics,
  registerMerchantShop
};
