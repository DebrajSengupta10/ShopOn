const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');

// @desc    Get all users with filtering and pagination
// @route   GET /api/users
// @access  Private (Super Admin)
const getUsers = async (req, res, next) => {
  try {
    const { role, status, search, page = 1, limit = 20 } = req.query;
    const where = {};

    if (role) where.role = role;
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } }
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          phone: true,
          status: true,
          shopId: true,
          shop: { select: { id: true, name: true, slug: true, logo: true, status: true } },
          createdAt: true
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take
      })
    ]);

    // Attach _id for compatibility
    const formattedUsers = users.map(u => ({ ...u, _id: u.id }));

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / take),
      users: formattedUsers
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new user (admin, shop admin, customer)
// @route   POST /api/users
// @access  Private (Super Admin)
const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, shopId, phone, status } = req.body;

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email is already registered' });
    }

    if (role === 'shop_admin' && shopId) {
      const shop = await prisma.shop.findUnique({ where: { id: shopId } });
      if (!shop) {
        return res.status(404).json({ success: false, message: 'Assigned shop not found' });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password || 'ShopOn@123', salt);

    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        password: hashedPassword,
        role: role || 'customer',
        shopId: role === 'shop_admin' ? (shopId || null) : null,
        phone: phone || '',
        status: status || 'active'
      }
    });

    if (role === 'shop_admin' && shopId) {
      await prisma.shop.update({
        where: { id: shopId },
        data: { ownerId: user.id }
      });
    }

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: {
        id: user.id,
        _id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        shopId: user.shopId,
        status: user.status
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user status / role / details
// @route   PUT /api/users/:id
// @access  Private (Super Admin)
const updateUser = async (req, res, next) => {
  try {
    const { name, email, role, shopId, status, phone, password } = req.body;
    const updateData = {};

    if (name) updateData.name = name;
    if (email) updateData.email = email.toLowerCase().trim();
    if (role) updateData.role = role;
    if (phone !== undefined) updateData.phone = phone;
    if (status) updateData.status = status;
    if (shopId !== undefined) {
      updateData.shopId = shopId || null;
      if (shopId) {
        await prisma.shop.update({
          where: { id: shopId },
          data: { ownerId: req.params.id }
        });
      }
    }
    if (password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(password, salt);
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: updateData
    });

    res.json({
      success: true,
      message: 'User updated successfully',
      user: {
        id: user.id,
        _id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        shopId: user.shopId,
        status: user.status
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user order history
// @route   GET /api/users/:id/orders
// @access  Private (Super Admin)
const getUserOrders = async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { customerId: req.params.id },
      include: {
        subOrders: {
          include: {
            shop: { select: { id: true, name: true, logo: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const formattedOrders = orders.map(o => ({
      ...o,
      _id: o.id,
      subOrders: o.subOrders.map(s => ({
        ...s,
        _id: s.id,
        shopId: s.shop
      }))
    }));

    res.json({
      success: true,
      orders: formattedOrders
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  createUser,
  updateUser,
  getUserOrders
};
