const prisma = require('../config/prisma');
const { broadcastLiveMetrics } = require('../socket');

// @desc    Get inventory summary and items for shop
// @route   GET /api/inventory
// @access  Private (Shop Admin or Super Admin)
const getInventory = async (req, res, next) => {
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
        message: 'Access denied: Unauthorized access to inventory'
      });
    }

    // Strict multi-tenant isolation: Shop admin only queries their own shop
    const where = shopId ? { shopId } : {};

    const products = await prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        sku: true,
        totalStock: true,
        hasVariants: true,
        variants: true,
        basePrice: true,
        discountPrice: true,
        images: true,
        shopId: true,
        shop: { select: { id: true, name: true } }
      },
      orderBy: { totalStock: 'asc' }
    });

    const lowStockItems = [];
    const inStockItems = [];
    const outOfStockItems = [];

    const formattedProducts = products.map(p => {
      const formatted = {
        ...p,
        _id: p.id,
        shopId: p.shop ? { ...p.shop, _id: p.shop.id } : null
      };

      if (p.hasVariants && p.variants && p.variants.length > 0) {
        p.variants.forEach(v => {
          let variantName = 'Standard';
          if (Array.isArray(v.attributeValues)) {
            variantName = v.attributeValues.map(a => `${a.name}: ${a.value}`).join(', ');
          } else if (typeof v.attributeValues === 'object' && v.attributeValues !== null) {
            variantName = Object.entries(v.attributeValues).map(([k, val]) => `${k}: ${val}`).join(', ');
          }

          const price = v.discountPrice > 0 ? v.discountPrice : v.price;
          const item = {
            productId: p.id,
            productName: p.name,
            variantId: v.id,
            sku: v.sku,
            variantName,
            stock: v.stock,
            price,
            image: v.image || (p.images && p.images[0]) || '',
            hasVariants: true
          };

          if (v.stock === 0) outOfStockItems.push(item);
          else if (v.stock <= 5) lowStockItems.push(item);
          else inStockItems.push(item);
        });
      } else {
        const price = p.discountPrice > 0 ? p.discountPrice : p.basePrice;
        const item = {
          productId: p.id,
          productName: p.name,
          variantId: null,
          sku: p.sku,
          variantName: 'Standard',
          stock: p.totalStock,
          price,
          image: (p.images && p.images[0]) || '',
          hasVariants: false
        };

        if (p.totalStock === 0) outOfStockItems.push(item);
        else if (p.totalStock <= 5) lowStockItems.push(item);
        else inStockItems.push(item);
      }

      return formatted;
    });

    res.json({
      success: true,
      summary: {
        totalItemsCount: inStockItems.length + lowStockItems.length + outOfStockItems.length,
        inStockCount: inStockItems.length,
        lowStockCount: lowStockItems.length,
        outOfStockCount: outOfStockItems.length
      },
      lowStockItems,
      allProducts: formattedProducts
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update stock for a product or variant
// @route   PUT /api/inventory/stock
// @access  Private (Shop Admin or Super Admin)
const updateStock = async (req, res, next) => {
  try {
    const { productId, variantId, newStock } = req.body;

    if (!productId || newStock === undefined || Number(newStock) < 0) {
      return res.status(400).json({ success: false, message: 'Invalid product or stock value' });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { variants: true }
    });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const userShopId = req.user.shopId || req.user.shop?.id;
    if (req.user.role === 'shop_admin') {
      if (!userShopId || product.shopId !== userShopId) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: Cannot modify another shop’s inventory'
        });
      }
    }

    let updatedProduct;

    if (variantId && product.hasVariants) {
      await prisma.productVariant.update({
        where: { id: variantId },
        data: { stock: Number(newStock) }
      });

      const allVariants = await prisma.productVariant.findMany({
        where: { productId: product.id }
      });

      const totalStock = allVariants.reduce((sum, v) => sum + v.stock, 0);

      updatedProduct = await prisma.product.update({
        where: { id: product.id },
        data: { totalStock },
        include: { variants: true }
      });
    } else {
      updatedProduct = await prisma.product.update({
        where: { id: product.id },
        data: { totalStock: Number(newStock) },
        include: { variants: true }
      });
    }

    res.json({
      success: true,
      message: 'Stock updated successfully',
      product: {
        ...updatedProduct,
        _id: updatedProduct.id
      }
    });

    broadcastLiveMetrics({ shopIds: [product.shopId] }).catch(err => console.error('[Socket Broadcast Error]:', err));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getInventory,
  updateStock
};
