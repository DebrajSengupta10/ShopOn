const express = require('express');
const router = express.Router();
const {
  getProducts,
  getProductDetails,
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', getProducts);
router.get('/admin/shop-products', protect, authorize('super_admin', 'shop_admin'), getAdminProducts);
router.post('/', protect, authorize('super_admin', 'shop_admin'), createProduct);
router.put('/:id', protect, authorize('super_admin', 'shop_admin'), updateProduct);
router.delete('/:id', protect, authorize('super_admin', 'shop_admin'), deleteProduct);
router.get('/:idOrSlug', getProductDetails);

module.exports = router;

