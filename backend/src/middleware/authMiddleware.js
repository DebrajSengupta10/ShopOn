const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'shopon_jwt_super_secret_key_2026_internship');
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: {
        addresses: true,
        shop: { select: { id: true, name: true, slug: true, logo: true, status: true, isVisible: true } },
        ownedShop: { select: { id: true, name: true, slug: true, logo: true, status: true, isVisible: true } }
      }
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'User belonging to token no longer exists' });
    }

    if (user.status === 'inactive' || user.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated or suspended' });
    }

    // Standardize shop association for shop admins (both assigned admin and owner)
    if (!user.shopId && user.ownedShop) {
      user.shopId = user.ownedShop.id;
      user.shop = user.ownedShop;
    }

    // Exclude password from req.user and attach _id for backward compatibility
    const { password, ...userWithoutPassword } = user;
    if (userWithoutPassword.addresses) {
      userWithoutPassword.addresses = userWithoutPassword.addresses.map(a => ({ ...a, _id: a.id }));
    }
    userWithoutPassword._id = user.id;
    req.user = userWithoutPassword;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Token invalid or expired' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role '${req.user ? req.user.role : 'unauthenticated'}' is not authorized to access this route`
      });
    }
    next();
  };
};

// Ensures shop admins only access their own shop's data
const shopTenantCheck = (req, res, next) => {
  if (req.user.role === 'super_admin') {
    req.targetShopId = req.params.shopId || req.query.shopId || req.body.shopId || null;
    return next();
  }

  if (req.user.role === 'shop_admin') {
    if (!req.user.shopId) {
      return res.status(403).json({ success: false, message: 'Shop Admin account is not associated with any shop' });
    }

    const requestedShopId = req.params.shopId || req.query.shopId || req.body.shopId;
    if (requestedShopId && requestedShopId.toString() !== req.user.shopId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Security Violation: Access denied to other shop data'
      });
    }

    req.targetShopId = req.user.shopId;
    return next();
  }

  return res.status(403).json({ success: false, message: 'Access denied' });
};

// Optional auth - populates req.user if valid token provided, but doesn't fail if absent
const optionalAuth = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'shopon_jwt_super_secret_key_2026_internship');
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: { addresses: true, shop: true }
    });

    if (user && user.status === 'active') {
      const { password, ...userWithoutPassword } = user;
      req.user = userWithoutPassword;
    }
  } catch {
    // Ignore invalid/expired token in optionalAuth
  }

  next();
};

module.exports = {
  protect,
  authorize,
  shopTenantCheck,
  optionalAuth
};
