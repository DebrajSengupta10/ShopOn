const { Server } = require('socket.io');
const prisma = require('../config/prisma');

let io = null;

const fetchAndEmitSuperAdminMetrics = async (targetId = null) => {
  if (!io) return;
  try {
    const [
      totalShops,
      activeShops,
      totalCustomers,
      totalShopAdmins,
      totalProducts,
      totalOrders,
      pendingOrders,
      processingOrders,
      completedOrders,
      cancelledOrders,
      revenueAgg,
      recentOrders,
      recentShops
    ] = await Promise.all([
      prisma.shop.count(),
      prisma.shop.count({ where: { status: 'active' } }),
      prisma.user.count({ where: { role: 'customer' } }),
      prisma.user.count({ where: { role: 'shop_admin' } }),
      prisma.product.count(),
      prisma.order.count(),
      prisma.order.count({ where: { overallStatus: 'pending' } }),
      prisma.order.count({ where: { overallStatus: 'processing' } }),
      prisma.order.count({ where: { overallStatus: 'completed' } }),
      prisma.order.count({ where: { overallStatus: 'cancelled' } }),
      prisma.order.aggregate({
        where: { overallStatus: { not: 'cancelled' } },
        _sum: { grandTotal: true }
      }),
      prisma.order.findMany({
        include: { customer: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 6
      }),
      prisma.shop.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5
      })
    ]);

    const totalRevenue = revenueAgg._sum.grandTotal || 0;

    const formattedRecentOrders = recentOrders.map(o => ({
      ...o,
      _id: o.id,
      customerId: o.customer ? { ...o.customer, _id: o.customer.id } : null
    }));

    const formattedRecentShops = recentShops.map(s => ({ ...s, _id: s.id }));

    const payload = {
      timestamp: new Date().toISOString(),
      metrics: {
        totalShops,
        activeShops,
        totalCustomers,
        totalShopAdmins,
        totalProducts,
        totalOrders,
        pendingOrders,
        processingOrders,
        completedOrders,
        cancelledOrders,
        totalRevenue,
        recentOrders: formattedRecentOrders,
        recentShops: formattedRecentShops
      }
    };

    if (targetId) {
      io.to(targetId).emit('super_admin_metrics_updated', payload);
    } else {
      io.to('super_admin').emit('super_admin_metrics_updated', payload);
    }
  } catch (err) {
    console.error('[Socket.io] Error fetching super admin metrics:', err);
  }
};

const fetchAndEmitShopMetrics = async (shopId, targetId = null) => {
  if (!io || !shopId) return;
  try {
    const [
      totalProducts,
      totalCategories,
      totalOrders,
      pendingOrders,
      processingOrders,
      completedOrders,
      cancelledOrders,
      recentOrders,
      lowStockProducts,
      salesAgg
    ] = await Promise.all([
      prisma.product.count({ where: { shopId } }),
      prisma.category.count({ where: { shopId } }),
      prisma.subOrder.count({ where: { shopId } }),
      prisma.subOrder.count({ where: { shopId, status: 'pending' } }),
      prisma.subOrder.count({ where: { shopId, status: { in: ['confirmed', 'processing', 'packed'] } } }),
      prisma.subOrder.count({ where: { shopId, status: 'delivered' } }),
      prisma.subOrder.count({ where: { shopId, status: 'cancelled' } }),
      prisma.subOrder.findMany({
        where: { shopId },
        include: { customer: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5
      }),
      prisma.product.findMany({
        where: {
          shopId,
          totalStock: { lte: 5 }
        },
        take: 10
      }),
      prisma.subOrder.aggregate({
        where: { shopId, status: { not: 'cancelled' } },
        _sum: { totalAmount: true }
      })
    ]);

    const totalSales = salesAgg._sum.totalAmount || 0;

    const formattedRecentOrders = recentOrders.map(o => ({
      ...o,
      _id: o.id,
      customerId: o.customer ? { ...o.customer, _id: o.customer.id } : null
    }));

    const formattedLowStock = lowStockProducts.map(p => ({ ...p, _id: p.id }));

    const payload = {
      shopId,
      timestamp: new Date().toISOString(),
      metrics: {
        totalProducts,
        totalCategories,
        totalOrders,
        pendingOrders,
        processingOrders,
        completedOrders,
        cancelledOrders,
        totalSales,
        lowStockCount: formattedLowStock.length,
        lowStockProducts: formattedLowStock,
        recentOrders: formattedRecentOrders
      }
    };

    if (targetId) {
      io.to(targetId).emit('shop_metrics_updated', payload);
    } else {
      io.to(`shop_${shopId}`).emit('shop_metrics_updated', payload);
    }
  } catch (err) {
    console.error(`[Socket.io] Error fetching shop metrics for ${shopId}:`, err);
  }
};

const fetchAndEmitUserAnalytics = async (userId, targetId = null) => {
  if (!io || !userId) return;
  try {
    const [ordersCount, totalSpentAgg, latestOrders] = await Promise.all([
      prisma.order.count({ where: { customerId: userId } }),
      prisma.order.aggregate({
        where: { customerId: userId, overallStatus: { not: 'cancelled' } },
        _sum: { grandTotal: true }
      }),
      prisma.order.findMany({
        where: { customerId: userId },
        orderBy: { createdAt: 'desc' },
        take: 3,
        select: {
          id: true,
          orderNumber: true,
          overallStatus: true,
          grandTotal: true,
          createdAt: true
        }
      })
    ]);

    const payload = {
      userId,
      timestamp: new Date().toISOString(),
      analytics: {
        totalOrders: ordersCount,
        totalSpent: totalSpentAgg._sum.grandTotal || 0,
        latestOrders: latestOrders.map(o => ({ ...o, _id: o.id }))
      }
    };

    if (targetId) {
      io.to(targetId).emit('user_analytics_updated', payload);
    } else {
      io.to(`user_${userId}`).emit('user_analytics_updated', payload);
    }
  } catch (err) {
    console.error(`[Socket.io] Error fetching user analytics for ${userId}:`, err);
  }
};

/**
 * Universal broadcast trigger to refresh dashboards whenever an event happens
 * (e.g., order created, status updated, inventory changed, shop added)
 */
const broadcastLiveMetrics = async ({ shopIds = [], userId = null } = {}) => {
  // Always update Super Admin platform analytics
  await fetchAndEmitSuperAdminMetrics();

  // Update specific shops or all active shops if none specified
  if (Array.isArray(shopIds) && shopIds.length > 0) {
    for (const sid of shopIds) {
      await fetchAndEmitShopMetrics(sid);
    }
  }

  // Update user specific telemetry if given
  if (userId) {
    await fetchAndEmitUserAnalytics(userId);
  }
};

const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
    }
  });

  io.on('connection', (socket) => {
    // console.log(`[Socket.io] Client connected: ${socket.id}`);

    socket.on('join_dashboard', (data) => {
      if (!data) return;
      const { role, shopId, userId } = data;

      if (role === 'super_admin') {
        socket.join('super_admin');
        fetchAndEmitSuperAdminMetrics(socket.id);
      }

      if (shopId) {
        socket.join(`shop_${shopId}`);
        fetchAndEmitShopMetrics(shopId, socket.id);
      }

      if (userId) {
        socket.join(`user_${userId}`);
        fetchAndEmitUserAnalytics(userId, socket.id);
      }
    });

    socket.on('request_metrics_refresh', (data) => {
      if (!data) return;
      if (data.role === 'super_admin') fetchAndEmitSuperAdminMetrics(socket.id);
      if (data.shopId) fetchAndEmitShopMetrics(data.shopId, socket.id);
      if (data.userId) fetchAndEmitUserAnalytics(data.userId, socket.id);
    });

    socket.on('disconnect', () => {
      // Clean disconnect
    });
  });

  console.log('[ShopOn Socket.io] Real-time analytics engine initialized');
  return io;
};

const getIO = () => io;

module.exports = {
  initSocket,
  getIO,
  fetchAndEmitSuperAdminMetrics,
  fetchAndEmitShopMetrics,
  fetchAndEmitUserAnalytics,
  broadcastLiveMetrics
};
