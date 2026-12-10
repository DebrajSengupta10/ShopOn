const Razorpay = require('razorpay');

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

if (!keyId || !keySecret) {
  console.warn('[Razorpay Config] WARNING: RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is not configured in .env');
}

// Strict safety check: Ensure Razorpay Test Mode is exclusively enforced
if (keyId && !keyId.startsWith('rzp_test_')) {
  console.error('[Razorpay Config] CRITICAL SAFETY ERROR: Non-test key detected! Only Razorpay Test Mode is permitted.');
  throw new Error('Safety Violation: Only Razorpay Test Mode credentials (rzp_test_*) are permitted.');
}

const razorpay = new Razorpay({
  key_id: keyId || 'rzp_test_placeholder',
  key_secret: keySecret || 'placeholder_secret'
});

console.log('[Razorpay Config] Initialized in Test Mode (Sandbox Environment) with Key ID:', keyId ? `${keyId.substring(0, 12)}...` : 'NONE');

module.exports = razorpay;
