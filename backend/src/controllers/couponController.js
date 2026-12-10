const prisma = require('../config/prisma');

const formatCoupon = (c) => ({
  ...c,
  _id: c.id,
  shopId: c.shop ? { ...c.shop, _id: c.shop.id } : c.shopId
});

// @desc    Validate coupon code
// @route   POST /api/coupons/validate
// @access  Public / Customer
const validateCoupon = async (req, res, next) => {
  try {
    const { code, cartTotal, shopIds = [] } = req.body;

    if (!code) {
      return res.status(400).json({ success: false, message: 'Please provide a coupon code' });
    }

    const coupon = await prisma.coupon.findFirst({
      where: {
        code: code.toUpperCase().trim(),
        isActive: true
      }
    });

    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Invalid coupon code' });
    }

    // Check validity dates
    const now = new Date();
    if (now < coupon.validFrom || now > coupon.validUntil) {
      return res.status(400).json({ success: false, message: 'Coupon code has expired or is not yet active' });
    }

    // Check usage limits
    if (coupon.usageLimit > 0 && coupon.timesUsed >= coupon.usageLimit) {
      return res.status(400).json({ success: false, message: 'Coupon usage limit has been reached' });
    }

    // Check minimum order value
    if (cartTotal && Number(cartTotal) < coupon.minOrderValue) {
      return res.status(400).json({
        success: false,
        message: `Minimum order amount of ₹${coupon.minOrderValue} required for this coupon`
      });
    }

    // Check if shop-specific coupon
    if (coupon.shopId && !shopIds.includes(coupon.shopId)) {
      return res.status(400).json({
        success: false,
        message: 'This coupon is only valid for items from a specific shop'
      });
    }

    let discountAmount = 0;
    if (cartTotal) {
      if (coupon.discountType === 'percentage') {
        discountAmount = Math.round((Number(cartTotal) * coupon.discountValue) / 100);
        if (coupon.maxDiscount > 0 && discountAmount > coupon.maxDiscount) {
          discountAmount = coupon.maxDiscount;
        }
      } else {
        discountAmount = coupon.discountValue;
      }
    }

    res.json({
      success: true,
      message: 'Coupon applied successfully',
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discountAmount,
        minOrderValue: coupon.minOrderValue,
        shopId: coupon.shopId
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all public published coupons for customer coupons page
// @route   GET /api/coupons/public
// @access  Public
const getPublicCoupons = async (req, res, next) => {
  try {
    const { search, shopId, discountType } = req.query;
    const now = new Date();

    const where = {
      isActive: true,
      isPublished: true,
      validUntil: { gte: now }
    };

    if (shopId) {
      if (shopId === 'global') {
        where.shopId = null;
      } else {
        where.shopId = shopId;
      }
    }

    if (discountType) {
      where.discountType = discountType;
    }

    if (search) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { shop: { name: { contains: search, mode: 'insensitive' } } }
      ];
    }

    const coupons = await prisma.coupon.findMany({
      where,
      include: {
        shop: {
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            banner: true,
            rating: true,
            status: true,
            isVisible: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Exclude coupons belonging to shops that are not active or not visible
    const validCoupons = coupons.filter(c => {
      if (!c.shopId) return true; // Platform wide coupon
      return c.shop && c.shop.status === 'active' && c.shop.isVisible;
    });

    res.json({
      success: true,
      count: validCoupons.length,
      coupons: validCoupons.map(formatCoupon)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get coupons (Admin / Shop Admin)
// @route   GET /api/coupons
// @access  Private (Shop Admin or Super Admin)
const getCoupons = async (req, res, next) => {
  try {
    const where = {};
    if (req.user.role === 'shop_admin') {
      const userShopId = req.user.shopId || req.user.shop?.id;
      if (!userShopId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Shop Admin account is not associated with any shop'
        });
      }
      where.shopId = userShopId;
    } else if (req.user.role === 'super_admin' && req.query.shopId) {
      where.shopId = req.query.shopId;
    }

    const coupons = await prisma.coupon.findMany({
      where,
      include: {
        shop: { select: { id: true, name: true, slug: true, logo: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      coupons: coupons.map(formatCoupon)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create coupon
// @route   POST /api/coupons
// @access  Private (Shop Admin or Super Admin)
const createCoupon = async (req, res, next) => {
  try {
    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderValue,
      maxDiscount,
      validUntil,
      usageLimit,
      shopId,
      isPublished = true
    } = req.body;

    if (!code || !discountValue || !validUntil) {
      return res.status(400).json({ success: false, message: 'Code, discount value, and expiry date are required' });
    }

    const cleanCode = code.toUpperCase().trim();
    const existing = await prisma.coupon.findUnique({
      where: { code: cleanCode }
    });

    if (existing) {
      return res.status(400).json({ success: false, message: 'Coupon code already exists' });
    }

    let targetShopId = null;
    if (req.user.role === 'shop_admin') {
      targetShopId = req.user.shopId;
    } else if (shopId) {
      targetShopId = shopId;
    }

    const coupon = await prisma.coupon.create({
      data: {
        code: cleanCode,
        description: description || '',
        discountType: discountType || 'percentage',
        discountValue: Number(discountValue),
        minOrderValue: Number(minOrderValue) || 0,
        maxDiscount: Number(maxDiscount) || 0,
        validUntil: new Date(validUntil),
        usageLimit: Number(usageLimit) || 100,
        shopId: targetShopId,
        isActive: true,
        isPublished: Boolean(isPublished)
      },
      include: {
        shop: { select: { id: true, name: true, slug: true, logo: true } }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Coupon created successfully',
      coupon: formatCoupon(coupon)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle publish status of a coupon
// @route   PATCH /api/coupons/:id/publish
// @access  Private (Shop Admin or Super Admin)
const togglePublishCoupon = async (req, res, next) => {
  try {
    const coupon = await prisma.coupon.findUnique({
      where: { id: req.params.id },
      include: { shop: { select: { id: true, name: true } } }
    });

    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Coupon not found' });
    }

    if (req.user.role === 'shop_admin' && coupon.shopId && coupon.shopId !== req.user.shopId) {
      return res.status(403).json({ success: false, message: 'Permission denied for this shop coupon' });
    }

    const newPublishedStatus = req.body.isPublished !== undefined
      ? Boolean(req.body.isPublished)
      : !coupon.isPublished;

    const updated = await prisma.coupon.update({
      where: { id: req.params.id },
      data: { isPublished: newPublishedStatus },
      include: { shop: { select: { id: true, name: true, slug: true, logo: true } } }
    });

    res.json({
      success: true,
      message: `Coupon ${newPublishedStatus ? 'published to customer coupons page' : 'unpublished and hidden from customer coupons page'}`,
      coupon: formatCoupon(updated)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete coupon
// @route   DELETE /api/coupons/:id
// @access  Private (Shop Admin or Super Admin)
const deleteCoupon = async (req, res, next) => {
  try {
    const coupon = await prisma.coupon.findUnique({
      where: { id: req.params.id }
    });

    if (!coupon) {
      return res.status(404).json({ success: false, message: 'Coupon not found' });
    }

    if (req.user.role === 'shop_admin' && coupon.shopId && coupon.shopId !== req.user.shopId) {
      return res.status(403).json({ success: false, message: 'Permission denied' });
    }

    await prisma.coupon.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: 'Coupon deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  validateCoupon,
  getPublicCoupons,
  getCoupons,
  createCoupon,
  togglePublishCoupon,
  deleteCoupon
};
