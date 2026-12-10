const express = require('express');
const router = express.Router();
const { getSalesReport } = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('super_admin'));
router.get('/sales', getSalesReport);

module.exports = router;

