const express = require('express');
const router = express.Router();
const {
  getShops,
  getShopDetails,
  createShop,
  updateShop,
  getMyShop,
  updateMyShop,
  getShopMetrics,
  getSuperAdminMetrics,
  registerMerchantShop
} = require('../controllers/shopController');
const { protect, authorize, shopTenantCheck, optionalAuth } = require('../middleware/authMiddleware');

// Public
router.get('/', optionalAuth, getShops);
router.post('/merchant-register', optionalAuth, registerMerchantShop);

// Shop Admin specific
router.get('/admin/me', protect, authorize('shop_admin'), getMyShop);
router.put('/admin/me', protect, authorize('shop_admin'), updateMyShop);
router.get('/admin/metrics', protect, authorize('shop_admin'), getShopMetrics);

// Super Admin specific
router.get('/admin/super-metrics', protect, authorize('super_admin'), getSuperAdminMetrics);
router.post('/', protect, authorize('super_admin'), createShop);
router.put('/:id', protect, authorize('super_admin'), updateShop);

// Public shop details
router.get('/:idOrSlug', getShopDetails);

module.exports = router;

