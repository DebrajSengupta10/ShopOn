const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const generateToken = require('../utils/generateToken');

const formatAddress = (addr) => {
  if (!addr) return null;
  return {
    ...addr,
    _id: addr.id
  };
};

// @desc    Register a new customer
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide name, email, and password' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email is already registered' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        password: hashedPassword,
        phone: phone || '',
        role: 'customer'
      },
      include: { addresses: true }
    });

    const token = generateToken(user.id);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: {
        id: user.id,
        _id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        addresses: (user.addresses || []).map(formatAddress)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user (Customer, Shop Admin, Super Admin)
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        addresses: true,
        shop: { select: { id: true, name: true, slug: true, logo: true, status: true, isVisible: true } }
      }
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (user.status === 'inactive' || user.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated or suspended' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = generateToken(user.id);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        _id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        shopId: user.shopId,
        shop: user.shop,
        phone: user.phone,
        status: user.status,
        addresses: (user.addresses || []).map(formatAddress)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged in user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        addresses: true,
        shop: true
      }
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      user: {
        ...userWithoutPassword,
        _id: user.id,
        addresses: (user.addresses || []).map(formatAddress)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const updateData = {};
    if (req.body.name) updateData.name = req.body.name;
    if (req.body.phone !== undefined) updateData.phone = req.body.phone;

    if (req.body.password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(req.body.password, salt);
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
      include: { addresses: true }
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updatedUser.id,
        _id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        phone: updatedUser.phone,
        addresses: (updatedUser.addresses || []).map(formatAddress)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add shipping address
// @route   POST /api/auth/addresses
// @access  Private (Customer)
const addAddress = async (req, res, next) => {
  try {
    const { label, street, city, state, postalCode, country, phone, isDefault } = req.body;

    if (!street || !city || !state || !postalCode || !phone) {
      return res.status(400).json({ success: false, message: 'Please provide all required address fields' });
    }

    const existingCount = await prisma.address.count({ where: { userId: req.user.id } });
    const shouldBeDefault = isDefault || existingCount === 0;

    if (shouldBeDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user.id },
        data: { isDefault: false }
      });
    }

    await prisma.address.create({
      data: {
        userId: req.user.id,
        label: label || 'Home',
        street,
        city,
        state,
        postalCode,
        country: country || 'India',
        phone,
        isDefault: shouldBeDefault
      }
    });

    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' }
    });

    res.status(201).json({
      success: true,
      message: 'Address added successfully',
      addresses: addresses.map(formatAddress)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update shipping address
// @route   PUT /api/auth/addresses/:id
// @access  Private (Customer)
const updateAddress = async (req, res, next) => {
  try {
    const { label, street, city, state, postalCode, country, phone, isDefault } = req.body;

    if (isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user.id },
        data: { isDefault: false }
      });
    }

    await prisma.address.update({
      where: { id: req.params.id },
      data: {
        label,
        street,
        city,
        state,
        postalCode,
        country,
        phone,
        isDefault
      }
    });

    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      message: 'Address updated successfully',
      addresses: addresses.map(formatAddress)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete shipping address
// @route   DELETE /api/auth/addresses/:id
// @access  Private (Customer)
const deleteAddress = async (req, res, next) => {
  try {
    await prisma.address.delete({ where: { id: req.params.id } });

    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      message: 'Address deleted successfully',
      addresses: addresses.map(formatAddress)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user's own account (Excluding Super Admin)
// @route   DELETE /api/auth/profile
// @access  Private
const deleteAccount = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    if (user.role === 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Super Admin accounts are protected and cannot be deleted.'
      });
    }

    const userId = user.id;

    // If shop admin, detach user from shop to preserve shop data and prevent foreign key conflicts
    if (user.role === 'shop_admin') {
      await prisma.shop.updateMany({
        where: { ownerId: userId },
        data: { ownerId: null }
      });
      await prisma.user.update({
        where: { id: userId },
        data: { shopId: null }
      });
    }

    // Delete ephemeral user-associated data
    await prisma.cart.deleteMany({ where: { userId } });
    await prisma.address.deleteMany({ where: { userId } });
    await prisma.review.deleteMany({ where: { customerId: userId } });

    // Check if user has orders or suborders
    const orderCount = await prisma.order.count({ where: { customerId: userId } });
    const subOrderCount = await prisma.subOrder.count({ where: { customerId: userId } });

    if (orderCount === 0 && subOrderCount === 0) {
      // Safe to hard delete user record
      await prisma.user.delete({ where: { id: userId } });
    } else {
      // Anonymize user to satisfy privacy while preserving historical order logs
      await prisma.user.update({
        where: { id: userId },
        data: {
          name: 'Deleted User',
          email: `deleted_${Date.now()}_${user.email}`,
          password: 'ACCOUNT_DELETED',
          phone: '',
          status: 'inactive'
        }
      });
    }

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  addAddress,
  updateAddress,
  deleteAddress,
  deleteAccount
};
