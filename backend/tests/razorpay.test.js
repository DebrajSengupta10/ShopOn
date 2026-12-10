const crypto = require('crypto');
const prisma = require('../src/config/prisma');

async function runRazorpayTestSuite() {
  const baseUrl = 'http://localhost:5000/api';
  console.log('====================================================');
  console.log('   RAZORPAY TEST MODE & PAYMENT INTEGRATION SUITE   ');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // 1. Authenticate Customer
    console.log('--- 1. Authenticating Test Customer ---');
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'customer@shopon.com', password: 'Customer@123' })
    }).then(r => r.json());

    assert(loginRes.success && loginRes.token, 'Customer logged in successfully');
    const token = loginRes.token;
    const customerId = loginRes.user.id;

    // 2. Ensure Customer has an Item in Cart
    console.log('\n--- 2. Setting Up Test Order ---');
    const productsRes = await fetch(`${baseUrl}/products?limit=1`).then(r => r.json());
    const testProduct = productsRes.products[0];
    assert(testProduct, `Fetched active test product: "${testProduct.name}"`);

    const addCartRes = await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        productId: testProduct.id,
        quantity: 1,
        variantId: testProduct.variants && testProduct.variants[0] ? testProduct.variants[0].id : null
      })
    }).then(r => r.json());
    assert(addCartRes.success, 'Added product to cart successfully');

    // 3. Create Order with paymentMethod: 'razorpay'
    const orderRes = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        shippingAddress: {
          street: '123 Test Boulevard',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560001',
          phone: '+91 98765 43210'
        },
        paymentMethod: 'razorpay'
      })
    }).then(r => r.json());

    assert(orderRes.success && orderRes.order, `Order created: #${orderRes.order.orderNumber}`);
    assert(orderRes.order.paymentStatus === 'pending', 'Order paymentStatus starts as "pending" for Razorpay');
    assert(orderRes.order.overallStatus === 'pending', 'Order overallStatus starts as "pending"');

    // Verify cart still contains items for pending online payment
    const cartCheck = await prisma.cart.findUnique({
      where: { userId: customerId },
      include: { items: true }
    });
    assert(cartCheck && cartCheck.items.length > 0, 'Products remain in cart while online payment is pending');

    const internalOrderId = orderRes.order._id || orderRes.order.id;
    const expectedAmountInPaise = Math.round(orderRes.order.grandTotal * 100);

    // 4. Create Razorpay Payment Order via POST /api/payments/create-order
    console.log('\n--- 3. Testing POST /api/payments/create-order ---');
    const rzpOrderRes = await fetch(`${baseUrl}/payments/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ orderId: internalOrderId })
    }).then(r => r.json());

    assert(rzpOrderRes.success, 'Razorpay order created successfully');
    assert(rzpOrderRes.keyId && rzpOrderRes.keyId.startsWith('rzp_test_'), 'Backend returned Razorpay Test Key ID');
    assert(rzpOrderRes.razorpayOrderId && rzpOrderRes.razorpayOrderId.startsWith('order_'), `Generated Razorpay Order ID: ${rzpOrderRes.razorpayOrderId}`);
    assert(rzpOrderRes.amount === expectedAmountInPaise, `Amount in paise matches database grand total (${expectedAmountInPaise} paise)`);

    // Verify Payment table record in PostgreSQL
    const dbPayment = await prisma.payment.findFirst({
      where: { razorpayOrderId: rzpOrderRes.razorpayOrderId }
    });
    assert(dbPayment !== null, 'Payment attempt record found in PostgreSQL database');
    assert(dbPayment && dbPayment.status === 'CREATED', 'Payment status in PostgreSQL is initially "CREATED"');

    // 5. Security: Unauthorized User Attempting Payment
    console.log('\n--- 4. Testing Security: Unauthorized Customer Payment Attempt ---');
    const otherUserRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Intruder User',
        email: `intruder_${Date.now()}@test.com`,
        password: 'Password@123'
      })
    }).then(r => r.json());

    const unauthorizedRes = await fetch(`${baseUrl}/payments/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${otherUserRes.token}`
      },
      body: JSON.stringify({ orderId: internalOrderId })
    });
    assert(unauthorizedRes.status === 403, 'Unauthorized customer payment attempt rejected with HTTP 403');

    // 6. Security: Invalid Cryptographic Signature
    console.log('\n--- 5. Testing Security: Tampered / Invalid Signature ---');
    const fakeSignatureRes = await fetch(`${baseUrl}/payments/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        razorpay_order_id: rzpOrderRes.razorpayOrderId,
        razorpay_payment_id: `pay_test_tampered_${Date.now()}`,
        razorpay_signature: 'invalid_forged_cryptographic_signature',
        orderId: internalOrderId
      })
    });
    assert(fakeSignatureRes.status === 400, 'Tampered cryptographic signature rejected with HTTP 400');

    const failedPaymentRecord = await prisma.payment.findFirst({
      where: { razorpayOrderId: rzpOrderRes.razorpayOrderId }
    });
    assert(failedPaymentRecord.status === 'FAILED', 'Failed signature attempt recorded as status "FAILED" in PostgreSQL');

    // 7. Testing Valid Payment Status Verification API
    console.log('\n--- 6. Testing GET /api/payments/status/:orderId ---');
    const statusRes = await fetch(`${baseUrl}/payments/status/${internalOrderId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    }).then(r => r.json());

    assert(statusRes.success, 'Retrieved payment status for order');
    assert(statusRes.orderId === internalOrderId, 'Payment status belongs to the requested order');
    assert(Array.isArray(statusRes.paymentAttempts), 'Payment attempts array is present');

    // 7. Testing Incomplete / Failed Payment API
    console.log('\n--- 7. Testing Incomplete/Failed Payment Recording (POST /api/payments/fail) ---');
    const failRes = await fetch(`${baseUrl}/payments/fail`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        orderId: internalOrderId,
        razorpay_order_id: rzpOrderRes.razorpayOrderId,
        reason: 'Payment window closed before completion'
      })
    }).then(r => r.json());

    assert(failRes.success, 'POST /api/payments/fail recorded incomplete payment successfully');
    const incompleteDbOrder = await prisma.order.findUnique({ where: { id: internalOrderId } });
    assert(incompleteDbOrder.paymentStatus === 'incomplete', 'Order paymentStatus updated to "incomplete"');

    // 8. Testing Razorpay Webhook Integration (Signature Verification & Idempotency)
    console.log('\n--- 8. Testing Razorpay Webhook Endpoint (POST /api/payments/webhook) ---');
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;

    // Create a new fresh test order for webhook test
    const webhookOrder = await prisma.order.create({
      data: {
        orderNumber: `ORD-WH-${Date.now().toString().slice(-6)}`,
        customerId,
        customerName: 'Webhook Tester',
        customerEmail: 'customer@shopon.com',
        customerPhone: '+91 99999 88888',
        shippingAddress: { street: 'Test St', city: 'Bengaluru', state: 'KA', postalCode: '560001', phone: '9999988888' },
        totalAmount: 100,
        grandTotal: 100,
        paymentMethod: 'razorpay',
        paymentStatus: 'pending',
        overallStatus: 'pending'
      }
    });

    const mockRzpOrderId = `order_wh_${Date.now()}`;
    const mockRzpPaymentId = `pay_wh_${Date.now()}`;

    await prisma.payment.create({
      data: {
        orderId: webhookOrder.id,
        userId: customerId,
        razorpayOrderId: mockRzpOrderId,
        amount: 10000,
        currency: 'INR',
        status: 'CREATED'
      }
    });

    const webhookPayload = JSON.stringify({
      entity: 'event',
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: mockRzpPaymentId,
            order_id: mockRzpOrderId,
            amount: 10000,
            currency: 'INR',
            status: 'captured',
            method: 'upi'
          }
        }
      }
    });

    const validWebhookSig = crypto
      .createHmac('sha256', webhookSecret)
      .update(Buffer.from(webhookPayload))
      .digest('hex');

    // Test with invalid webhook signature
    const invalidWhRes = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': 'invalid_webhook_signature'
      },
      body: webhookPayload
    });
    assert(invalidWhRes.status === 400, 'Invalid webhook signature rejected with HTTP 400');

    // Test with valid webhook signature
    const validWhRes = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': validWebhookSig
      },
      body: webhookPayload
    });
    assert(validWhRes.status === 200, 'Valid webhook processed with HTTP 200');

    // Verify Database state after webhook
    const updatedDbOrder = await prisma.order.findUnique({ where: { id: webhookOrder.id } });
    assert(updatedDbOrder.paymentStatus === 'paid', 'Webhook atomically updated Order paymentStatus to "paid"');
    assert(updatedDbOrder.overallStatus === 'processing', 'Webhook atomically updated Order overallStatus to "processing"');

    // Test Webhook Idempotency (duplicate delivery)
    const dupWhRes = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-razorpay-signature': validWebhookSig
      },
      body: webhookPayload
    });
    assert(dupWhRes.status === 200, 'Duplicate webhook handled idempotently with HTTP 200 without error');

    // Clean up temporary intruder user
    await prisma.user.delete({ where: { id: otherUserRes.user.id } });

    console.log('\n====================================================');
    console.log(`TEST SUITE FINISHED: ${passed} PASSED, ${failed} FAILED`);
    console.log('====================================================');
  } catch (error) {
    console.error('Test Suite encountered an unexpected error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

runRazorpayTestSuite();
