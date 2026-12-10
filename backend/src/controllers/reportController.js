const prisma = require('../config/prisma');

// @desc    Get comprehensive sales & platform reports
// @route   GET /api/reports/sales
// @access  Private (Super Admin)
const getSalesReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const matchWhere = { overallStatus: { not: 'cancelled' } };

    if (startDate || endDate) {
      matchWhere.createdAt = {};
      if (startDate) matchWhere.createdAt.gte = new Date(startDate);
      if (endDate) matchWhere.createdAt.lte = new Date(endDate);
    }

    // 1. Overall totals
    const aggregate = await prisma.order.aggregate({
      where: matchWhere,
      _sum: { grandTotal: true },
      _count: { id: true },
      _avg: { grandTotal: true }
    });

    const totals = {
      totalRevenue: aggregate._sum.grandTotal || 0,
      totalOrders: aggregate._count.id || 0,
      avgOrderValue: Math.round(aggregate._avg.grandTotal || 0)
    };

    // 2. Daily / Monthly trend
    const ordersForTrend = await prisma.order.findMany({
      where: matchWhere,
      select: { createdAt: true, grandTotal: true },
      orderBy: { createdAt: 'asc' }
    });

    const trendMap = {};
    ordersForTrend.forEach(o => {
      const dateStr = o.createdAt.toISOString().slice(0, 10);
      if (!trendMap[dateStr]) {
        trendMap[dateStr] = { _id: dateStr, revenue: 0, orders: 0 };
      }
      trendMap[dateStr].revenue += o.grandTotal;
      trendMap[dateStr].orders += 1;
    });
    const salesTrend = Object.values(trendMap).slice(-30);

    // 3. Shop-wise sales
    const subOrders = await prisma.subOrder.findMany({
      where: { status: { not: 'cancelled' } },
      include: { shop: { select: { id: true, name: true } } }
    });

    const shopMap = {};
    subOrders.forEach(so => {
      const sId = so.shopId;
      const sName = so.shop ? so.shop.name : 'Unknown Shop';
      if (!shopMap[sId]) {
        shopMap[sId] = { shopId: sId, _id: sId, shopName: sName, totalSales: 0, orderCount: 0 };
      }
      shopMap[sId].totalSales += so.totalAmount;
      shopMap[sId].orderCount += 1;
    });
    const shopSales = Object.values(shopMap).sort((a, b) => b.totalSales - a.totalSales);

    // 4. Status breakdown
    const statusGroup = await prisma.order.groupBy({
      by: ['overallStatus'],
      _count: { id: true }
    });
    const statusCounts = statusGroup.map(g => ({
      _id: g.overallStatus,
      count: g._count.id
    }));

    res.json({
      success: true,
      report: {
        totals,
        salesTrend,
        shopSales,
        statusCounts
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSalesReport
};
