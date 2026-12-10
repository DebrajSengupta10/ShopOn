const prisma = require('../config/prisma');

// Helper to compute shop-grouped cart structure and pricing
const calculateCartDetails = async (cartItems) => {
  const setting = await prisma.setting.findFirst() || {
    taxRatePercentage: 18,
    defaultShippingFee: 50,
    freeShippingThreshold: 999
  };

  // Group by shopId
  const shopGroupsMap = {};

  for (const item of cartItems) {
    const shopIdStr = item.shopId;
    const shopDoc = item.shop || {};

    if (!shopGroupsMap[shopIdStr]) {
      shopGroupsMap[shopIdStr] = {
        shop: {
          id: shopDoc.id || shopIdStr,
          _id: shopDoc.id || shopIdStr,
          name: shopDoc.name || 'Shop',
          slug: shopDoc.slug || '',
          logo: shopDoc.logo || '',
          shippingSettings: {
            flatRate: shopDoc.flatRate !== undefined ? shopDoc.flatRate : 40,
            freeShippingThreshold: shopDoc.freeShippingThreshold !== undefined ? shopDoc.freeShippingThreshold : 999
          }
        },
        items: [],
        subtotal: 0
      };
    }

    const itemTotal = item.price * item.quantity;
    shopGroupsMap[shopIdStr].subtotal += itemTotal;
    shopGroupsMap[shopIdStr].items.push({
      _id: item.id,
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      name: item.name,
      variantName: item.variantName,
      sku: item.sku,
      price: item.price,
      quantity: item.quantity,
      image: item.image,
      itemTotal
    });
  }

  const shopGroups = [];
  let cartSubtotal = 0;
  let cartShipping = 0;
  let cartTax = 0;

  for (const key of Object.keys(shopGroupsMap)) {
    const group = shopGroupsMap[key];
    const threshold = group.shop.shippingSettings.freeShippingThreshold || setting.freeShippingThreshold || 999;
    const flatRate = group.shop.shippingSettings.flatRate !== undefined ? group.shop.shippingSettings.flatRate : (setting.defaultShippingFee || 40);

    const shippingFee = group.subtotal >= threshold ? 0 : flatRate;
    const tax = Math.round((group.subtotal * (setting.taxRatePercentage || 18)) / 100);
    const groupTotal = group.subtotal + shippingFee + tax;

    cartSubtotal += group.subtotal;
    cartShipping += shippingFee;
    cartTax += tax;

    shopGroups.push({
      ...group,
      shippingFee,
      tax,
      groupTotal
    });
  }

  const grandTotal = cartSubtotal + cartShipping + cartTax;

  return {
    shopGroups,
    subtotal: cartSubtotal,
    shippingFee: cartShipping,
    tax: cartTax,
    grandTotal,
    totalItems: cartItems.reduce((acc, item) => acc + item.quantity, 0)
  };
};

// @desc    Get user's shopping cart
// @route   GET /api/cart
// @access  Private (Customer)
const getCart = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;

    let cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            shop: { select: { id: true, name: true, slug: true, logo: true, flatRate: true, freeShippingThreshold: true } }
          }
        }
      }
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
        include: {
          items: {
            include: {
              shop: { select: { id: true, name: true, slug: true, logo: true, flatRate: true, freeShippingThreshold: true } }
            }
          }
        }
      });
    }

    const calculated = await calculateCartDetails(cart.items);

    const formattedItems = cart.items.map(i => ({
      ...i,
      _id: i.id,
      shopId: i.shop ? { ...i.shop, _id: i.shop.id } : i.shopId
    }));

    res.json({
      success: true,
      cart: {
        _id: cart.id,
        id: cart.id,
        items: formattedItems,
        ...calculated
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add item to cart
// @route   POST /api/cart/items
// @access  Private (Customer)
const addToCart = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { productId, variantId, quantity = 1 } = req.body;

    if (!productId) {
      return res.status(400).json({ success: false, message: 'Product ID is required' });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { variants: true }
    });

    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: 'Product is unavailable or does not exist' });
    }

    let finalPrice = product.discountPrice > 0 ? product.discountPrice : product.basePrice;
    let finalSku = product.sku;
    let variantName = '';
    let itemImage = (product.images && product.images[0]) || '';
    let availableStock = product.totalStock;

    if (product.hasVariants && product.variants && product.variants.length > 0) {
      if (!variantId) {
        return res.status(400).json({ success: false, message: 'Please select product variants (e.g. Size, Color) before adding to cart' });
      }

      const variant = product.variants.find(v => v.id === variantId);
      if (!variant || !variant.isActive) {
        return res.status(404).json({ success: false, message: 'Selected variant is unavailable' });
      }

      finalPrice = variant.discountPrice > 0 ? variant.discountPrice : variant.price;
      finalSku = variant.sku;

      if (Array.isArray(variant.attributeValues)) {
        variantName = variant.attributeValues.map(a => `${a.name}: ${a.value}`).join(' / ');
      } else if (typeof variant.attributeValues === 'object' && variant.attributeValues !== null) {
        variantName = Object.entries(variant.attributeValues).map(([k, v]) => `${k}: ${v}`).join(' / ');
      }

      if (variant.image) itemImage = variant.image;
      availableStock = variant.stock;
    }

    if (availableStock < quantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${availableStock} item(s) currently available in stock`
      });
    }

    let cart = await prisma.cart.findUnique({
      where: { userId }
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId }
      });
    }

    // Check if item + variant is already in cart
    const existingItem = await prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        productId,
        variantId: variantId || null
      }
    });

    if (existingItem) {
      const newQty = existingItem.quantity + Number(quantity);
      if (newQty > availableStock) {
        return res.status(400).json({
          success: false,
          message: `Cannot add more. Reached available stock limit of ${availableStock}`
        });
      }
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQty }
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: product.id,
          variantId: variantId || null,
          shopId: product.shopId,
          name: product.name,
          variantName,
          sku: finalSku,
          price: finalPrice,
          quantity: Number(quantity),
          image: itemImage
        }
      });
    }

    const updatedCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: {
        items: {
          include: {
            shop: { select: { id: true, name: true, slug: true, logo: true, flatRate: true, freeShippingThreshold: true } }
          }
        }
      }
    });

    const calculated = await calculateCartDetails(updatedCart.items);
    const formattedItems = updatedCart.items.map(i => ({
      ...i,
      _id: i.id,
      shopId: i.shop ? { ...i.shop, _id: i.shop.id } : i.shopId
    }));

    res.json({
      success: true,
      message: 'Added to cart successfully',
      cart: {
        _id: updatedCart.id,
        id: updatedCart.id,
        items: formattedItems,
        ...calculated
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update cart item quantity
// @route   PUT /api/cart/items/:itemId
// @access  Private (Customer)
const updateCartItemQuantity = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { quantity } = req.body;
    const newQty = Number(quantity);

    if (newQty < 1) {
      return res.status(400).json({ success: false, message: 'Quantity must be at least 1' });
    }

    const cart = await prisma.cart.findUnique({
      where: { userId }
    });

    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    const item = await prisma.cartItem.findFirst({
      where: { id: req.params.itemId, cartId: cart.id }
    });

    if (!item) {
      return res.status(404).json({ success: false, message: 'Cart item not found' });
    }

    // Verify stock
    const product = await prisma.product.findUnique({
      where: { id: item.productId },
      include: { variants: true }
    });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    let availableStock = product.totalStock;
    if (item.variantId && product.hasVariants) {
      const variant = product.variants.find(v => v.id === item.variantId);
      if (variant) availableStock = variant.stock;
    }

    if (newQty > availableStock) {
      return res.status(400).json({
        success: false,
        message: `Only ${availableStock} unit(s) available in stock`
      });
    }

    await prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity: newQty }
    });

    const updatedCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: {
        items: {
          include: {
            shop: { select: { id: true, name: true, slug: true, logo: true, flatRate: true, freeShippingThreshold: true } }
          }
        }
      }
    });

    const calculated = await calculateCartDetails(updatedCart.items);
    const formattedItems = updatedCart.items.map(i => ({
      ...i,
      _id: i.id,
      shopId: i.shop ? { ...i.shop, _id: i.shop.id } : i.shopId
    }));

    res.json({
      success: true,
      message: 'Cart updated',
      cart: {
        _id: updatedCart.id,
        id: updatedCart.id,
        items: formattedItems,
        ...calculated
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove item from cart
// @route   DELETE /api/cart/items/:itemId
// @access  Private (Customer)
const removeCartItem = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;

    const cart = await prisma.cart.findUnique({
      where: { userId }
    });

    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }

    await prisma.cartItem.deleteMany({
      where: { id: req.params.itemId, cartId: cart.id }
    });

    const updatedCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: {
        items: {
          include: {
            shop: { select: { id: true, name: true, slug: true, logo: true, flatRate: true, freeShippingThreshold: true } }
          }
        }
      }
    });

    const calculated = await calculateCartDetails(updatedCart ? updatedCart.items : []);
    const formattedItems = (updatedCart ? updatedCart.items : []).map(i => ({
      ...i,
      _id: i.id,
      shopId: i.shop ? { ...i.shop, _id: i.shop.id } : i.shopId
    }));

    res.json({
      success: true,
      message: 'Item removed from cart',
      cart: {
        _id: updatedCart ? updatedCart.id : cart.id,
        id: updatedCart ? updatedCart.id : cart.id,
        items: formattedItems,
        ...calculated
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Clear user cart
// @route   DELETE /api/cart
// @access  Private (Customer)
const clearCart = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;

    const cart = await prisma.cart.findUnique({
      where: { userId }
    });

    if (cart) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id }
      });
    }

    res.json({
      success: true,
      message: 'Cart cleared successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItemQuantity,
  removeCartItem,
  clearCart
};
