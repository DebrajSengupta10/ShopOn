const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getOrderDetails,
  cancelOrder,
  getShopSubOrders,
  updateSubOrderStatus,
  getAllOrdersAdmin
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

// Customer / Buyer endpoints (accessible by customers, shop admins, and super admins purchasing on the platform)
router.post('/', authorize('customer', 'shop_admin', 'super_admin'), createOrder);
router.get('/my-orders', getMyOrders);
router.put('/:id/cancel', cancelOrder);

// Shop Admin endpoints (Strict isolation)
router.get('/shop/sub-orders', authorize('shop_admin', 'super_admin'), getShopSubOrders);
router.put('/shop/sub-orders/:id/status', authorize('shop_admin', 'super_admin'), updateSubOrderStatus);

// Super Admin platform-wide
router.get('/admin/all', authorize('super_admin'), getAllOrdersAdmin);

// Common order details
router.get('/:id', getOrderDetails);

module.exports = router;

