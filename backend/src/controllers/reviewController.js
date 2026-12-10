const prisma = require('../config/prisma');

const formatReview = (r) => ({
  ...r,
  _id: r.id,
  productId: r.product ? { ...r.product, _id: r.product.id } : r.productId,
  customerId: r.customer ? { ...r.customer, _id: r.customer.id } : r.customerId,
  shopId: r.shop ? { ...r.shop, _id: r.shop.id } : r.shopId
});

// @desc    Add a review for a product
// @route   POST /api/reviews
// @access  Private (Customer)
const addReview = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { productId, rating, title, comment } = req.body;

    if (!productId || !rating || !comment) {
      return res.status(400).json({ success: false, message: 'Product ID, rating (1-5), and comment are required' });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId }
    });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Check if customer purchased this product
    const purchased = await prisma.orderItem.findFirst({
      where: {
        productId,
        subOrder: {
          customerId: userId,
          status: { in: ['delivered', 'shipped', 'completed', 'confirmed'] }
        }
      }
    });

    if (!purchased) {
      return res.status(400).json({
        success: false,
        message: 'Only verified purchasers of this item can leave a review'
      });
    }

    // Check for duplicate review
    const existingReview = await prisma.review.findFirst({
      where: {
        productId,
        customerId: userId
      }
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted a review for this product'
      });
    }

    const review = await prisma.review.create({
      data: {
        productId,
        shopId: product.shopId,
        customerId: userId,
        customerName: req.user.name,
        rating: Number(rating),
        title: title || '',
        comment,
        isApproved: true
      }
    });

    // Recompute product average rating & review count
    const reviews = await prisma.review.findMany({
      where: { productId, isApproved: true }
    });
    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    await prisma.product.update({
      where: { id: productId },
      data: {
        rating: Math.round(avgRating * 10) / 10,
        reviewCount: reviews.length
      }
    });

    res.status(201).json({
      success: true,
      message: 'Review posted successfully',
      review: formatReview(review)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reviews for a product
// @route   GET /api/reviews/product/:productId
// @access  Public
const getProductReviews = async (req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { productId: req.params.productId, isApproved: true },
      include: {
        customer: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      reviews: reviews.map(formatReview)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reviews for Shop Admin
// @route   GET /api/reviews/shop
// @access  Private (Shop Admin or Super Admin)
const getShopReviews = async (req, res, next) => {
  try {
    let shopId;
    if (req.user.role === 'shop_admin') {
      shopId = req.user.shopId || req.user.shop?.id;
      if (!shopId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Shop Admin account is not associated with any shop'
        });
      }
    } else if (req.user.role === 'super_admin') {
      shopId = req.query.shopId;
    } else {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Unauthorized access to shop reviews'
      });
    }

    const where = shopId ? { shopId } : {};

    const reviews = await prisma.review.findMany({
      where,
      include: {
        product: { select: { id: true, name: true, images: true, slug: true } },
        customer: { select: { id: true, name: true, email: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      reviews: reviews.map(formatReview)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete/Moderate review
// @route   DELETE /api/reviews/:id
// @access  Private (Super Admin)
const deleteReview = async (req, res, next) => {
  try {
    const review = await prisma.review.findUnique({
      where: { id: req.params.id }
    });

    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    const productId = review.productId;
    await prisma.review.delete({
      where: { id: req.params.id }
    });

    // Recompute product average rating
    const reviews = await prisma.review.findMany({
      where: { productId, isApproved: true }
    });
    const avgRating = reviews.length > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) : 0;

    await prisma.product.update({
      where: { id: productId },
      data: {
        rating: Math.round(avgRating * 10) / 10,
        reviewCount: reviews.length
      }
    });

    res.json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addReview,
  getProductReviews,
  getShopReviews,
  deleteReview
};
