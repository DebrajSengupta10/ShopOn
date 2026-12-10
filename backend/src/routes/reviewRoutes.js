const express = require('express');
const router = express.Router();
const {
  addReview,
  getProductReviews,
  getShopReviews,
  deleteReview
} = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/product/:productId', getProductReviews);

router.post('/', protect, authorize('customer', 'shop_admin', 'super_admin'), addReview);
router.get('/shop', protect, authorize('shop_admin', 'super_admin'), getShopReviews);
router.delete('/:id', protect, authorize('super_admin'), deleteReview);

module.exports = router;

