const express = require('express');
const router = express.Router();
const {
  createPaymentOrder,
  verifyPayment,
  getPaymentStatus,
  handleWebhook,
  recordPaymentFailure
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

// Customer payment endpoints (Authenticated)
router.post('/create-order', protect, createPaymentOrder);
router.post('/verify', protect, verifyPayment);
router.post('/fail', protect, recordPaymentFailure);
router.get('/status/:orderId', protect, getPaymentStatus);

// Webhook endpoint (Public, Signature-Verified)
router.post('/webhook', handleWebhook);

module.exports = router;
