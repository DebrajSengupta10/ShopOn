const prisma = require('../config/prisma');
const { broadcastLiveMetrics } = require('../socket');

const formatSubOrder = (so) => {
  if (!so) return null;
  const items = (so.items || []).map(i => ({
    ...i,
    _id: i.id
  }));

  return {
    ...so,
    _id: so.id,
    shopId: so.shop ? { ...so.shop, _id: so.shop.id } : so.shopId,
    customerId: so.customer ? { ...so.customer, _id: so.customer.id } : so.customerId,
    parentOrderId: so.parentOrder ? { ...so.parentOrder, _id: so.parentOrder.id } : so.parentOrderId,
    shipment: {
      trackingNumber: so.trackingNumber || '',
      courier: so.courier || '',
      shippedAt: so.shippedAt || null,
      deliveredAt: so.deliveredAt || null
    },
    items
  };
};

const formatOrder = (ord) => {
  if (!ord) return null;
  return {
    ...ord,
    _id: ord.id,
    customerId: ord.customer ? { ...ord.customer, _id: ord.customer.id } : ord.customerId,
    couponApplied: {
      code: ord.couponCode,
      discountValue: ord.couponDiscount || 0
    },
    subOrders: (ord.subOrders || []).map(formatSubOrder)
  };
};

// @desc    Create consolidated order with shop-specific sub-orders (Checkout)
// @route   POST /api/orders
// @access  Private (Customer)
const createOrder = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    let { shippingAddress, paymentMethod = 'razorpay', couponCode } = req.body;

    // Standardize online payment method to Razorpay
    if (paymentMethod === 'online_sandbox') {
      paymentMethod = 'razorpay';
    }

    if (!shippingAddress || !shippingAddress.street || !shippingAddress.city || !shippingAddress.postalCode || !shippingAddress.phone) {
      return res.status(400).json({ success: false, message: 'Complete shipping address is required' });
    }

    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: { include: { variants: true, shop: true } }
          }
        }
      }
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Shopping cart is empty' });
    }

    const setting = await prisma.setting.findFirst() || {
      taxRatePercentage: 18,
      defaultShippingFee: 50,
      freeShippingThreshold: 999
    };

    // Group items by shop and validate stock & pricing
    const shopItemsMap = {};

    for (const item of cart.items) {
      const product = item.product;
      if (!product || !product.isActive) {
        return res.status(400).json({ success: false, message: `Product "${item.name}" is no longer available` });
      }

      let currentPrice = product.discountPrice > 0 ? product.discountPrice : product.basePrice;
      let availableStock = product.totalStock;

      if (item.variantId && product.hasVariants) {
        const variant = product.variants.find(v => v.id === item.variantId);
        if (!variant || !variant.isActive) {
          return res.status(400).json({ success: false, message: `Variant for "${item.name}" is no longer available` });
        }
        currentPrice = variant.discountPrice > 0 ? variant.discountPrice : variant.price;
        availableStock = variant.stock;
      }

      if (availableStock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${item.name}". Only ${availableStock} left in stock.`
        });
      }

      const shopIdStr = product.shopId;
      if (!shopItemsMap[shopIdStr]) {
        shopItemsMap[shopIdStr] = {
          shop: product.shop,
          items: []
        };
      }

      shopItemsMap[shopIdStr].items.push({
        productId: product.id,
        variantId: item.variantId || null,
        name: product.name,
        variantName: item.variantName || '',
        sku: item.sku || product.sku,
        price: currentPrice,
        quantity: item.quantity,
        subtotal: currentPrice * item.quantity,
        image: item.image || (product.images && product.images[0]) || ''
      });
    }

    // Coupon discount calculation
    let appliedCoupon = null;
    if (couponCode) {
      const coupon = await prisma.coupon.findFirst({
        where: {
          code: couponCode.toUpperCase().trim(),
          isActive: true,
          validUntil: { gte: new Date() }
        }
      });

      if (coupon && (coupon.usageLimit > coupon.timesUsed)) {
        appliedCoupon = coupon;
      }
    }

    // Generate unique order number (e.g. ORD-202611-1001)
    const timestamp = Date.now().toString().slice(-6);
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const parentOrderNumber = `ORD-${timestamp}-${randomSuffix}`;

    let parentSubtotal = 0;
    let parentShipping = 0;
    let parentTax = 0;

    const subOrderCalculations = [];
    const shopKeys = Object.keys(shopItemsMap);

    for (let i = 0; i < shopKeys.length; i++) {
      const shopId = shopKeys[i];
      const { shop, items } = shopItemsMap[shopId];

      const subOrderNumber = `${parentOrderNumber}-S${i + 1}`;
      const subOrderSubtotal = items.reduce((sum, item) => sum + item.subtotal, 0);

      const threshold = (shop && shop.freeShippingThreshold !== undefined) ? shop.freeShippingThreshold : (setting.freeShippingThreshold || 999);
      const flatRate = (shop && shop.flatRate !== undefined) ? shop.flatRate : (setting.defaultShippingFee || 40);

      const shippingFee = subOrderSubtotal >= threshold ? 0 : flatRate;
      const tax = Math.round((subOrderSubtotal * (setting.taxRatePercentage || 18)) / 100);
      const totalAmount = subOrderSubtotal + shippingFee + tax;

      parentSubtotal += subOrderSubtotal;
      parentShipping += shippingFee;
      parentTax += tax;

      subOrderCalculations.push({
        shopId,
        subOrderNumber,
        items,
        subtotal: subOrderSubtotal,
        shippingFee,
        tax,
        totalAmount
      });
    }

    let discountAmount = 0;
    if (appliedCoupon) {
      if (appliedCoupon.discountType === 'percentage') {
        discountAmount = Math.round((parentSubtotal * appliedCoupon.discountValue) / 100);
        if (appliedCoupon.maxDiscount > 0 && discountAmount > appliedCoupon.maxDiscount) {
          discountAmount = appliedCoupon.maxDiscount;
        }
      } else {
        discountAmount = appliedCoupon.discountValue;
      }
    }

    const grandTotal = Math.max(0, parentSubtotal + parentShipping + parentTax - discountAmount);
    // Real Razorpay gateway transactions start as 'pending' and are only marked 'paid' after cryptographic verification
    const isPaidOnline = (paymentMethod === 'online_sandbox' || paymentMethod === 'card') && paymentMethod !== 'razorpay';

    // Atomic transaction for order creation, stock deduction, and cart clearing
    const createdParentOrder = await prisma.$transaction(async (tx) => {
      // 1. Create parent order
      const parentOrder = await tx.order.create({
        data: {
          orderNumber: parentOrderNumber,
          customerId: userId,
          customerName: req.user.name,
          customerEmail: req.user.email,
          customerPhone: shippingAddress.phone || req.user.phone || '',
          shippingAddress,
          totalAmount: parentSubtotal,
          discountAmount,
          taxAmount: parentTax,
          shippingFee: parentShipping,
          grandTotal,
          couponCode: appliedCoupon ? appliedCoupon.code : null,
          couponDiscount: discountAmount,
          paymentMethod,
          paymentStatus: isPaidOnline ? 'paid' : 'pending',
          paymentDetails: {
            transactionId: isPaidOnline ? `TXN-SANDBOX-${Date.now()}` : '',
            provider: isPaidOnline ? 'ShopOn Sandbox Gateway' : 'COD',
            paidAt: isPaidOnline ? new Date() : null
          },
          overallStatus: isPaidOnline ? 'processing' : 'pending'
        }
      });

      // 2. Create sub orders and order items
      for (const sub of subOrderCalculations) {
        const subOrder = await tx.subOrder.create({
          data: {
            subOrderNumber: sub.subOrderNumber,
            parentOrderId: parentOrder.id,
            shopId: sub.shopId,
            customerId: userId,
            shippingAddress,
            subtotal: sub.subtotal,
            discountAmount: 0,
            tax: sub.tax,
            shippingFee: sub.shippingFee,
            totalAmount: sub.totalAmount,
            status: isPaidOnline ? 'confirmed' : 'pending',
            statusHistory: [
              {
                status: 'pending',
                changedAt: new Date(),
                comment: 'Order placed by customer'
              },
              ...(isPaidOnline ? [{
                status: 'confirmed',
                changedAt: new Date(),
                comment: 'Payment verified successfully via sandbox'
              }] : [])
            ],
            paymentStatus: isPaidOnline ? 'paid' : 'pending',
            items: {
              create: sub.items.map(it => ({
                productId: it.productId,
                variantId: it.variantId,
                name: it.name,
                variantName: it.variantName,
                sku: it.sku,
                price: it.price,
                quantity: it.quantity,
                subtotal: it.subtotal,
                image: it.image
              }))
            }
          }
        });

        // Update shop total sales
        await tx.shop.update({
          where: { id: sub.shopId },
          data: { totalSales: { increment: sub.totalAmount } }
        });
      }

      // 3. Update coupon usage
      if (appliedCoupon) {
        await tx.coupon.update({
          where: { id: appliedCoupon.id },
          data: { timesUsed: { increment: 1 } }
        });
      }

      // 4. Deduct stock for all items
      for (const item of cart.items) {
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { decrement: item.quantity } }
          });
          const allVariants = await tx.productVariant.findMany({
            where: { productId: item.productId }
          });
          const totalStock = allVariants.reduce((sum, v) => sum + Math.max(0, v.stock), 0);
          await tx.product.update({
            where: { id: item.productId },
            data: { totalStock }
          });
        } else {
          await tx.product.update({
            where: { id: item.productId },
            data: { totalStock: { decrement: item.quantity } }
          });
        }
      }

      // 5. Clear user cart - ONLY when payment is completed immediately (e.g. Cash on Delivery)
      // For online payments (Razorpay), products remain in the cart until the payment is confirmed/verified
      if (paymentMethod === 'cod') {
        await tx.cartItem.deleteMany({
          where: { cartId: cart.id }
        });
      }

      return tx.order.findUnique({
        where: { id: parentOrder.id },
        include: {
          subOrders: {
            include: {
              shop: { select: { id: true, name: true, slug: true, logo: true, phone: true, email: true } },
              items: true
            }
          }
        }
      });
    });

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      order: formatOrder(createdParentOrder)
    });

    // Real-time Socket.io Live Analytics push
    broadcastLiveMetrics({
      shopIds: Object.keys(shopItemsMap),
      userId
    }).catch(err => console.error('[Socket Broadcast Error]:', err));
  } catch (error) {
    next(error);
  }
};

// @desc    Get customer's orders
// @route   GET /api/orders/my-orders
// @access  Private (Customer)
const getMyOrders = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;

    const orders = await prisma.order.findMany({
      where: { customerId: userId },
      include: {
        subOrders: {
          include: {
            shop: { select: { id: true, name: true, slug: true, logo: true } },
            items: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      orders: orders.map(formatOrder)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single order details by ID
// @route   GET /api/orders/:id
// @access  Private (Customer, Shop Admin, Super Admin)
const getOrderDetails = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const userShopId = req.user.shopId || req.user.shop?.id;

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        subOrders: {
          include: {
            shop: { select: { id: true, name: true, slug: true, logo: true, address: true, phone: true, email: true } },
            items: true
          }
        }
      }
    });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // 1. If the user is the buyer who placed this order, they have full access to view their purchase
    if (order.customerId === userId) {
      return res.json({
        success: true,
        order: formatOrder(order)
      });
    }

    // 2. If viewing another customer's order:
    if (req.user.role === 'customer') {
      return res.status(403).json({ success: false, message: 'Permission denied: Cannot view another customer’s order' });
    }

    // Strict multi-tenant isolation for Shop Admin viewing other customers' orders:
    if (req.user.role === 'shop_admin') {
      if (!userShopId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Shop Admin account is not associated with any shop'
        });
      }

      // Check if this shop has any sub-orders in this order
      const myShopSubOrders = order.subOrders.filter(so => so.shopId === userShopId);
      if (myShopSubOrders.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: This order does not contain items from your shop'
        });
      }

      // STRICT MULTI-TENANT ISOLATION:
      // Shop admin MUST NEVER see sub-orders, items, or revenue from other shops!
      const isolatedOrder = {
        ...order,
        subOrders: myShopSubOrders
      };

      return res.json({
        success: true,
        order: formatOrder(isolatedOrder)
      });
    }

    res.json({
      success: true,
      order: formatOrder(order)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel order (Customer can cancel pending/confirmed order, restores inventory)
// @route   PUT /api/orders/:id/cancel
// @access  Private (Customer or Super Admin)
const cancelOrder = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;

    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        subOrders: {
          include: { items: true }
        }
      }
    });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.customerId !== userId && req.user.role !== 'super_admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this order' });
    }

    if (order.overallStatus === 'completed' || order.overallStatus === 'cancelled') {
      return res.status(400).json({ success: false, message: `Cannot cancel order with status ${order.overallStatus}` });
    }

    const updated = await prisma.$transaction(async (tx) => {
      // 1. Update overall status
      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: { overallStatus: 'cancelled' }
      });

      // 2. Cancel sub orders & restore stock
      for (const subOrder of order.subOrders) {
        if (subOrder.status !== 'cancelled' && subOrder.status !== 'delivered') {
          const currentHistory = Array.isArray(subOrder.statusHistory) ? subOrder.statusHistory : [];
          currentHistory.push({
            status: 'cancelled',
            changedAt: new Date(),
            comment: `Order cancelled by ${req.user.role === 'customer' ? 'Customer' : 'Admin'}`
          });

          await tx.subOrder.update({
            where: { id: subOrder.id },
            data: {
              status: 'cancelled',
              statusHistory: currentHistory
            }
          });

          // Restore stock
          for (const item of subOrder.items) {
            if (item.variantId) {
              await tx.productVariant.update({
                where: { id: item.variantId },
                data: { stock: { increment: item.quantity } }
              });
              const allVariants = await tx.productVariant.findMany({
                where: { productId: item.productId }
              });
              const totalStock = allVariants.reduce((sum, v) => sum + v.stock, 0);
              await tx.product.update({
                where: { id: item.productId },
                data: { totalStock }
              });
            } else {
              await tx.product.update({
                where: { id: item.productId },
                data: { totalStock: { increment: item.quantity } }
              });
            }
          }
        }
      }

      return tx.order.findUnique({
        where: { id: order.id },
        include: {
          subOrders: {
            include: {
              shop: { select: { id: true, name: true, slug: true, logo: true } },
              items: true
            }
          }
        }
      });
    });

    res.json({
      success: true,
      message: 'Order cancelled successfully and inventory restored',
      order: formatOrder(updated)
    });

    // Real-time Socket.io Live Analytics push
    broadcastLiveMetrics({
      shopIds: order.subOrders.map(so => so.shopId),
      userId: order.customerId
    }).catch(err => console.error('[Socket Broadcast Error]:', err));
  } catch (error) {
    next(error);
  }
};

// @desc    Get shop-specific sub-orders (Strict Shop Admin isolation)
// @route   GET /api/orders/shop/sub-orders
// @access  Private (Shop Admin or Super Admin)
const getShopSubOrders = async (req, res, next) => {
  try {
    let shopId;
    if (req.user.role === 'shop_admin') {
      shopId = req.user.shopId || req.user.shop?.id;
      if (!shopId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Shop Admin account is not associated with any shop'
        });
      }
    } else if (req.user.role === 'super_admin') {
      shopId = req.query.shopId;
    } else {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Unauthorized access to shop orders'
      });
    }

    // Strict multi-tenant isolation: Shop admin only queries their own sub-orders
    const where = shopId ? { shopId } : {};
    const { status, page = 1, limit = 20 } = req.query;

    if (status) where.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const [total, subOrders] = await Promise.all([
      prisma.subOrder.count({ where }),
      prisma.subOrder.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, email: true, phone: true } },
          shop: { select: { id: true, name: true, slug: true, logo: true } },
          parentOrder: { select: { id: true, orderNumber: true, paymentMethod: true, paymentStatus: true } },
          items: true
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take
      })
    ]);

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      subOrders: subOrders.map(formatSubOrder)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update sub-order status or shipment tracking (Shop Admin)
// @route   PUT /api/orders/shop/sub-orders/:id/status
// @access  Private (Shop Admin or Super Admin)
const updateSubOrderStatus = async (req, res, next) => {
  try {
    const subOrder = await prisma.subOrder.findUnique({
      where: { id: req.params.id }
    });

    if (!subOrder) {
      return res.status(404).json({ success: false, message: 'Sub-order not found' });
    }

    // Strict Shop Isolation check
    const userShopId = req.user.shopId || req.user.shop?.id;
    if (req.user.role === 'shop_admin') {
      if (!userShopId || subOrder.shopId !== userShopId) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: Cannot modify another shop’s order'
        });
      }
    }

    const { status, trackingNumber, courier, comment } = req.body;
    const data = {};
    const currentHistory = Array.isArray(subOrder.statusHistory) ? subOrder.statusHistory : [];

    if (status) {
      data.status = status;
      currentHistory.push({
        status,
        changedAt: new Date(),
        comment: comment || `Status updated to ${status}`
      });
      data.statusHistory = currentHistory;

      if (status === 'shipped') {
        data.shippedAt = new Date();
      } else if (status === 'delivered') {
        data.deliveredAt = new Date();
        data.paymentStatus = 'paid';
      }
    }

    if (trackingNumber !== undefined) data.trackingNumber = trackingNumber;
    if (courier !== undefined) data.courier = courier;

    const updatedSubOrder = await prisma.subOrder.update({
      where: { id: req.params.id },
      data,
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        shop: { select: { id: true, name: true, slug: true, logo: true } },
        parentOrder: { select: { id: true, orderNumber: true, paymentMethod: true, paymentStatus: true } },
        items: true
      }
    });

    // Check parent order if all sub-orders are completed
    const allSiblings = await prisma.subOrder.findMany({
      where: { parentOrderId: subOrder.parentOrderId }
    });

    if (allSiblings.length > 0) {
      const allDelivered = allSiblings.every(s => s.status === 'delivered');
      const allCancelled = allSiblings.every(s => s.status === 'cancelled');

      let newParentStatus = 'processing';
      let newPaymentStatus = undefined;

      if (allDelivered) {
        newParentStatus = 'completed';
        newPaymentStatus = 'paid';
      } else if (allCancelled) {
        newParentStatus = 'cancelled';
      }

      await prisma.order.update({
        where: { id: subOrder.parentOrderId },
        data: {
          overallStatus: newParentStatus,
          ...(newPaymentStatus ? { paymentStatus: newPaymentStatus } : {})
        }
      });
    }

    res.json({
      success: true,
      message: 'Sub-order updated successfully',
      subOrder: formatSubOrder(updatedSubOrder)
    });

    // Real-time Socket.io Live Analytics push
    broadcastLiveMetrics({
      shopIds: [subOrder.shopId],
      userId: subOrder.customerId
    }).catch(err => console.error('[Socket Broadcast Error]:', err));
  } catch (error) {
    next(error);
  }
};

// @desc    Get all orders (Super Admin Platform-Wide)
// @route   GET /api/orders/admin/all
// @access  Private (Super Admin)
const getAllOrdersAdmin = async (req, res, next) => {
  try {
    const { status, paymentStatus, page = 1, limit = 20 } = req.query;
    const where = {};

    if (status) where.overallStatus = status;
    if (paymentStatus) where.paymentStatus = paymentStatus;

    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, email: true, phone: true } },
          subOrders: {
            include: {
              shop: { select: { id: true, name: true, slug: true, logo: true } },
              items: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take
      })
    ]);

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      orders: orders.map(formatOrder)
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderDetails,
  cancelOrder,
  getShopSubOrders,
  updateSubOrderStatus,
  getAllOrdersAdmin
};
