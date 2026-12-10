const crypto = require('crypto');
const prisma = require('../config/prisma');
const razorpay = require('../config/razorpay');
const { broadcastLiveMetrics } = require('../socket');

/**
 * @desc    Create Razorpay Order for Checkout
 * @route   POST /api/payments/create-order
 * @access  Private (Customer)
 */
const createPaymentOrder = async (req, res, next) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Internal Order ID is required' });
    }

    // 1. Retrieve order from PostgreSQL
    const order = await prisma.order.findUnique({
      where: { id: orderId }
    });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // 2. Ownership Verification: Ensure order belongs to the authenticated customer
    if (order.customerId !== req.user.id && req.user.role !== 'super_admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized access to this order' });
    }

    // 3. Status Verification: Ensure order is eligible for payment
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ success: false, message: 'Order has already been paid' });
    }

    if (order.overallStatus === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Cannot initiate payment for a cancelled order' });
    }

    // 4. Trusted Price Calculation: Always calculate from database record, never frontend input
    const amountInPaise = Math.round(order.grandTotal * 100);

    if (amountInPaise <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid payable order amount' });
    }

    // 5. Create receipt identifier compliant with Razorpay's 40-char limit
    const cleanOrderNumber = order.orderNumber.replace(/[^a-zA-Z0-9_-]/g, '');
    const receipt = `rcpt_${cleanOrderNumber}`.slice(0, 40);

    // 6. Create Razorpay Order using Test Mode credentials
    const rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt,
      notes: {
        internalOrderId: order.id,
        orderNumber: order.orderNumber,
        customerId: req.user.id,
        customerEmail: req.user.email
      }
    });

    // 7. Store payment attempt in PostgreSQL
    const paymentRecord = await prisma.payment.create({
      data: {
        orderId: order.id,
        userId: req.user.id,
        razorpayOrderId: rzpOrder.id,
        amount: amountInPaise,
        currency: rzpOrder.currency || 'INR',
        status: 'CREATED',
        receipt: rzpOrder.receipt,
        rawResponse: rzpOrder
      }
    });

    // 8. Return required checkout parameters for React frontend
    res.status(200).json({
      success: true,
      keyId: process.env.RAZORPAY_KEY_ID,
      paymentId: paymentRecord.id,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customer: {
        name: order.customerName,
        email: order.customerEmail,
        phone: (order.customerPhone || '').replace(/\D/g, '').slice(-10)
      }
    });
  } catch (error) {
    console.error('[Razorpay createPaymentOrder Error]:', error);
    next(error);
  }
};

/**
 * @desc    Verify Razorpay Payment Signature and Capture Status
 * @route   POST /api/payments/verify
 * @access  Private (Customer)
 */
const verifyPayment = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing required Razorpay payment credentials for verification'
      });
    }

    // 1. Cryptographic HMAC SHA256 Signature Verification
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return res.status(500).json({ success: false, message: 'Server payment configuration error' });
    }

    const payloadToSign = `${razorpay_order_id}|${razorpay_payment_id}`;
    const generatedSignature = crypto
      .createHmac('sha256', secret)
      .update(payloadToSign)
      .digest('hex');

    let isSignatureValid = false;
    try {
      isSignatureValid = crypto.timingSafeEqual(
        Buffer.from(generatedSignature, 'utf-8'),
        Buffer.from(razorpay_signature, 'utf-8')
      );
    } catch {
      isSignatureValid = false;
    }

    if (!isSignatureValid) {
      // Record failed payment attempt
      try {
        await prisma.payment.updateMany({
          where: { razorpayOrderId: razorpay_order_id },
          data: {
            status: 'FAILED',
            failureReason: 'Cryptographic signature mismatch',
            razorpayPaymentId: razorpay_payment_id
          }
        });
      } catch (err) {
        // In case of unique constraint on a mock/duplicate payment ID, update status without overwriting paymentId
        await prisma.payment.updateMany({
          where: { razorpayOrderId: razorpay_order_id },
          data: {
            status: 'FAILED',
            failureReason: 'Cryptographic signature mismatch'
          }
        }).catch(() => {});
      }

      return res.status(400).json({
        success: false,
        message: 'Payment verification failed: Invalid signature'
      });
    }

    // 2. Find payment attempt in PostgreSQL
    const paymentAttempt = await prisma.payment.findFirst({
      where: { razorpayOrderId: razorpay_order_id },
      include: { order: true }
    });

    const targetOrderId = orderId || paymentAttempt?.orderId;
    if (!targetOrderId) {
      return res.status(404).json({ success: false, message: 'Associated order record not found' });
    }

    const order = await prisma.order.findUnique({
      where: { id: targetOrderId },
      include: { subOrders: true }
    });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found in database' });
    }

    // 3. Ownership Verification
    if (req.user && order.customerId !== req.user.id && req.user.role !== 'super_admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized order verification attempt' });
    }

    // 4. Retrieve payment details directly from Razorpay server API
    let rzpPayment;
    try {
      rzpPayment = await razorpay.payments.fetch(razorpay_payment_id);
    } catch (err) {
      console.error('[Razorpay fetch error]:', err);
      return res.status(502).json({
        success: false,
        message: 'Could not contact Razorpay servers to confirm payment status'
      });
    }

    // 5. Verify payment belongs to expected Razorpay order
    if (rzpPayment.order_id !== razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed: Razorpay order ID mismatch'
      });
    }

    // 6. Verify amount and currency
    const expectedAmountInPaise = Math.round(order.grandTotal * 100);
    if (rzpPayment.amount !== expectedAmountInPaise || rzpPayment.currency !== 'INR') {
      return res.status(400).json({
        success: false,
        message: `Payment amount or currency mismatch. Expected ${expectedAmountInPaise} INR, received ${rzpPayment.amount} ${rzpPayment.currency}`
      });
    }

    // 7. Confirm payment status is captured or authorized
    if (rzpPayment.status !== 'captured' && rzpPayment.status !== 'authorized') {
      await prisma.payment.updateMany({
        where: { razorpayOrderId: razorpay_order_id },
        data: {
          status: 'FAILED',
          failureReason: `Payment status is ${rzpPayment.status}`,
          razorpayPaymentId: razorpay_payment_id,
          rawResponse: rzpPayment
        }
      });

      return res.status(400).json({
        success: false,
        message: `Payment is ${rzpPayment.status}, not successfully captured`
      });
    }

    // 8. Prevent duplicate verification / duplicate order fulfillment
    if (order.paymentStatus === 'paid') {
      return res.status(200).json({
        success: true,
        message: 'Payment already verified and order marked as paid',
        order: {
          id: order.id,
          _id: order.id,
          orderNumber: order.orderNumber,
          paymentStatus: order.paymentStatus,
          overallStatus: order.overallStatus
        }
      });
    }

    // 9. Atomic PostgreSQL Transaction: Update payment and order statuses
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // A. Update Payment record
      await tx.payment.updateMany({
        where: { razorpayOrderId: razorpay_order_id },
        data: {
          status: 'CAPTURED',
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
          paymentMethod: rzpPayment.method || 'online',
          rawResponse: rzpPayment
        }
      });

      // B. Update Parent Order
      const parent = await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: 'paid',
          paymentMethod: 'razorpay',
          overallStatus: 'processing',
          paymentDetails: {
            provider: 'Razorpay Test Sandbox',
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id,
            method: rzpPayment.method,
            bank: rzpPayment.bank || null,
            wallet: rzpPayment.wallet || null,
            vpa: rzpPayment.vpa || null,
            email: rzpPayment.email || order.customerEmail,
            contact: rzpPayment.contact || order.customerPhone,
            paidAt: new Date()
          }
        }
      });

      // C. Update all Vendor SubOrders
      await tx.subOrder.updateMany({
        where: { parentOrderId: order.id },
        data: {
          paymentStatus: 'paid',
          status: 'confirmed'
        }
      });

      // D. Clear user cart now that online payment is verified and confirmed
      const userCart = await tx.cart.findUnique({
        where: { userId: order.customerId }
      });
      if (userCart) {
        await tx.cartItem.deleteMany({
          where: { cartId: userCart.id }
        });
      }

      return parent;
    });

    // 10. Broadcast real-time metrics update to Dashboards
    try {
      broadcastLiveMetrics();
    } catch {
      // Non-blocking socket broadcast
    }

    res.status(200).json({
      success: true,
      message: 'Payment successfully captured and order confirmed',
      order: {
        id: updatedOrder.id,
        _id: updatedOrder.id,
        orderNumber: updatedOrder.orderNumber,
        paymentStatus: updatedOrder.paymentStatus,
        overallStatus: updatedOrder.overallStatus,
        razorpayPaymentId: razorpay_payment_id
      }
    });
  } catch (error) {
    console.error('[Razorpay verifyPayment Error]:', error);
    next(error);
  }
};

/**
 * @desc    Get Payment Status for an Order
 * @route   GET /api/payments/status/:orderId
 * @access  Private (Customer / Super Admin)
 */
const getPaymentStatus = async (req, res, next) => {
  try {
    const { orderId } = req.params;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        payments: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            razorpayOrderId: true,
            razorpayPaymentId: true,
            amount: true,
            currency: true,
            status: true,
            paymentMethod: true,
            failureReason: true,
            createdAt: true,
            updatedAt: true
          }
        }
      }
    });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.customerId !== req.user.id && req.user.role !== 'super_admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    const latestPayment = order.payments[0] || null;

    res.status(200).json({
      success: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
      paymentStatus: order.paymentStatus,
      overallStatus: order.overallStatus,
      grandTotal: order.grandTotal,
      paymentMethod: order.paymentMethod,
      latestPayment,
      paymentAttempts: order.payments
    });
  } catch (error) {
    console.error('[Razorpay getPaymentStatus Error]:', error);
    next(error);
  }
};

/**
 * @desc    Razorpay Webhook Handler
 * @route   POST /api/payments/webhook
 * @access  Public (Signature-Verified Webhook)
 */
const handleWebhook = async (req, res, next) => {
  try {
    const webhookSignature = req.headers['x-razorpay-signature'];
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;

    if (!webhookSignature || !webhookSecret) {
      return res.status(400).json({ success: false, message: 'Missing webhook signature or server secret' });
    }

    // Ensure raw request body buffer is used for signature validation
    const rawBodyBuffer = req.rawBody || Buffer.from(JSON.stringify(req.body));
    const generatedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBodyBuffer)
      .digest('hex');

    let isValid = false;
    try {
      isValid = crypto.timingSafeEqual(
        Buffer.from(generatedSignature, 'utf-8'),
        Buffer.from(webhookSignature, 'utf-8')
      );
    } catch {
      isValid = false;
    }

    if (!isValid) {
      console.warn('[Razorpay Webhook] Invalid webhook signature received');
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }

    const event = req.body.event;
    const payload = req.body.payload;

    console.log(`[Razorpay Webhook] Processing verified event: ${event}`);

    // Handle payment.captured / order.paid
    if (event === 'payment.captured' || event === 'order.paid') {
      const paymentEntity = payload?.payment?.entity;
      const rzpOrderId = paymentEntity?.order_id;
      const rzpPaymentId = paymentEntity?.id;

      if (rzpOrderId) {
        const paymentRecord = await prisma.payment.findFirst({
          where: { razorpayOrderId: rzpOrderId },
          include: { order: true }
        });

        if (paymentRecord && paymentRecord.order && paymentRecord.order.paymentStatus !== 'paid') {
          await prisma.$transaction(async (tx) => {
            await tx.payment.updateMany({
              where: { razorpayOrderId: rzpOrderId },
              data: {
                status: 'CAPTURED',
                razorpayPaymentId: rzpPaymentId,
                paymentMethod: paymentEntity.method || 'online',
                rawResponse: paymentEntity
              }
            });

            await tx.order.update({
              where: { id: paymentRecord.orderId },
              data: {
                paymentStatus: 'paid',
                paymentMethod: 'razorpay',
                overallStatus: 'processing',
                paymentDetails: {
                  provider: 'Razorpay Test Sandbox (Webhook)',
                  razorpayOrderId: rzpOrderId,
                  razorpayPaymentId: rzpPaymentId,
                  method: paymentEntity.method,
                  paidAt: new Date()
                }
              }
            });

            await tx.subOrder.updateMany({
              where: { parentOrderId: paymentRecord.orderId },
              data: {
                paymentStatus: 'paid',
                status: 'confirmed'
              }
            });

            // Clear user cart now that payment is confirmed via webhook
            const userCart = await tx.cart.findUnique({
              where: { userId: paymentRecord.order.customerId }
            });
            if (userCart) {
              await tx.cartItem.deleteMany({
                where: { cartId: userCart.id }
              });
            }
          });

          try {
            broadcastLiveMetrics();
          } catch {}
        }
      }
    } else if (event === 'payment.failed') {
      const paymentEntity = payload?.payment?.entity;
      const rzpOrderId = paymentEntity?.order_id;
      const rzpPaymentId = paymentEntity?.id;
      const failureReason = paymentEntity?.error_description || 'Payment transaction failed';

      if (rzpOrderId) {
        await prisma.payment.updateMany({
          where: { razorpayOrderId: rzpOrderId },
          data: {
            status: 'FAILED',
            razorpayPaymentId: rzpPaymentId,
            failureReason,
            rawResponse: paymentEntity
          }
        });
      }
    }

    // Always respond 200 OK to Razorpay webhooks
    res.status(200).json({ status: 'ok', received: true });
  } catch (error) {
    console.error('[Razorpay Webhook Error]:', error);
    res.status(500).json({ success: false, message: 'Webhook processing error' });
  }
};

/**
 * @desc    Record Failed or Incomplete Payment Attempt
 * @route   POST /api/payments/fail
 * @access  Private (Customer)
 */
const recordPaymentFailure = async (req, res, next) => {
  try {
    const { orderId, razorpay_order_id, reason } = req.body;
    const userId = req.user.id || req.user._id;

    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Order ID is required' });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId }
    });

    if (!order || (order.customerId !== userId && req.user.role !== 'super_admin')) {
      return res.status(404).json({ success: false, message: 'Order not found or unauthorized' });
    }

    if (order.paymentStatus !== 'paid') {
      await prisma.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'incomplete'
        }
      });
    }

    if (razorpay_order_id) {
      await prisma.payment.updateMany({
        where: { razorpayOrderId: razorpay_order_id },
        data: {
          status: 'FAILED',
          failureReason: reason || 'Payment not completed or cancelled by customer'
        }
      });
    }

    res.json({
      success: true,
      message: 'Payment recorded as incomplete'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  getPaymentStatus,
  handleWebhook,
  recordPaymentFailure
};
