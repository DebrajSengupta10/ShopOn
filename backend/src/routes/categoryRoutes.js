const express = require('express');
const router = express.Router();
const {
  getCategories,
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory
} = require('../controllers/categoryController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', getCategories);
router.get('/admin/all', protect, authorize('super_admin', 'shop_admin'), getAdminCategories);
router.post('/', protect, authorize('super_admin', 'shop_admin'), createCategory);
router.put('/:id', protect, authorize('super_admin', 'shop_admin'), updateCategory);
router.delete('/:id', protect, authorize('super_admin', 'shop_admin'), deleteCategory);

module.exports = router;

