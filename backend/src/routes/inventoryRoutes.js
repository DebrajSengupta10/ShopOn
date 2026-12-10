const express = require('express');
const router = express.Router();
const {
  getInventory,
  updateStock
} = require('../controllers/inventoryController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('super_admin', 'shop_admin'));

router.get('/', getInventory);
router.put('/stock', updateStock);

module.exports = router;

