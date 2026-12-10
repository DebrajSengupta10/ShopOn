const express = require('express');
const router = express.Router();
const {
  validateCoupon,
  getPublicCoupons,
  getCoupons,
  createCoupon,
  togglePublishCoupon,
  deleteCoupon
} = require('../controllers/couponController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Public validation and public coupons page listing
router.post('/validate', validateCoupon);
router.get('/public', getPublicCoupons);

// Admin & Shop Admin routes
router.get('/', protect, authorize('super_admin', 'shop_admin'), getCoupons);
router.post('/', protect, authorize('super_admin', 'shop_admin'), createCoupon);
router.patch('/:id/publish', protect, authorize('super_admin', 'shop_admin'), togglePublishCoupon);
router.delete('/:id', protect, authorize('super_admin', 'shop_admin'), deleteCoupon);

module.exports = router;
