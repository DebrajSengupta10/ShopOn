const prisma = require('../config/prisma');
const { broadcastLiveMetrics } = require('../socket');

const formatProduct = (p) => {
  if (!p) return null;
  const categories = p.categories ? p.categories.map(pc => {
    const cat = pc.category || pc;
    return {
      _id: cat.id || cat._id,
      id: cat.id || cat._id,
      name: cat.name || '',
      slug: cat.slug || ''
    };
  }) : [];

  const variants = p.variants ? p.variants.map(v => {
    const vHasDiscount = v.discountPrice > 0 && v.price > v.discountPrice;
    const vDiscountPercent = vHasDiscount
      ? Math.round(((v.price - v.discountPrice) / v.price) * 100)
      : 0;
    return {
      ...v,
      _id: v.id,
      stock: v.stock,
      price: v.price,
      discountPrice: v.discountPrice,
      hasDiscount: vHasDiscount,
      discountPercent: vDiscountPercent
    };
  }) : [];

  const shop = p.shop ? {
    ...p.shop,
    _id: p.shop.id,
    shippingSettings: {
      flatRate: p.shop.flatRate,
      freeShippingThreshold: p.shop.freeShippingThreshold
    }
  } : null;

  const hasDiscount = p.discountPrice > 0 && p.basePrice > p.discountPrice;
  const discountPercent = hasDiscount
    ? Math.round(((p.basePrice - p.discountPrice) / p.basePrice) * 100)
    : 0;

  return {
    ...p,
    _id: p.id,
    shopId: shop,
    categories,
    variants,
    basePrice: p.basePrice,
    discountPrice: p.discountPrice,
    hasDiscount,
    discountPercent,
    totalStock: p.totalStock
  };
};

// @desc    Get all active products with comprehensive filtering, sorting, pagination
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res, next) => {
  try {
    const {
      search,
      category,
      shopId,
      brand,
      minPrice,
      maxPrice,
      isFeatured,
      sort,
      page = 1,
      limit = 12
    } = req.query;

    const where = { isActive: true };

    if (shopId) {
      where.shopId = shopId;
    }

    if (category) {
      const cat = await prisma.category.findFirst({
        where: {
          OR: [
            { id: category },
            { slug: category }
          ]
        },
        include: { subcategories: true }
      });

      if (cat) {
        const catIds = [cat.id, ...cat.subcategories.map(s => s.id)];
        where.categories = {
          some: {
            categoryId: { in: catIds }
          }
        };
      }
    }

    if (brand) {
      where.brand = { equals: brand, mode: 'insensitive' };
    }

    if (isFeatured !== undefined) {
      where.isFeatured = isFeatured === 'true';
    }

    if (minPrice || maxPrice) {
      where.basePrice = {};
      if (minPrice) where.basePrice.gte = Number(minPrice);
      if (maxPrice) where.basePrice.lte = Number(maxPrice);
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { brand: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
        { tags: { has: search } }
      ];
    }

    let orderBy = { createdAt: 'desc' };
    if (sort === 'price_asc') orderBy = { discountPrice: 'asc' };
    else if (sort === 'price_desc') orderBy = { discountPrice: 'desc' };
    else if (sort === 'popularity') orderBy = [{ reviewCount: 'desc' }, { rating: 'desc' }];
    else if (sort === 'rating') orderBy = [{ rating: 'desc' }, { reviewCount: 'desc' }];
    else if (sort === 'newest') orderBy = { createdAt: 'desc' };

    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: {
          shop: {
            select: { id: true, name: true, slug: true, logo: true, rating: true, flatRate: true, freeShippingThreshold: true }
          },
          categories: {
            include: {
              category: { select: { id: true, name: true, slug: true } }
            }
          },
          variants: true
        },
        orderBy,
        skip,
        take
      })
    ]);

    const formattedProducts = products.map(formatProduct);

    // Ensure price sorting is strictly based on Discount Price (effective selling price)
    if (sort === 'price_asc') {
      formattedProducts.sort((a, b) => {
        const pA = a.discountPrice > 0 ? a.discountPrice : a.basePrice;
        const pB = b.discountPrice > 0 ? b.discountPrice : b.basePrice;
        return pA - pB;
      });
    } else if (sort === 'price_desc') {
      formattedProducts.sort((a, b) => {
        const pA = a.discountPrice > 0 ? a.discountPrice : a.basePrice;
        const pB = b.discountPrice > 0 ? b.discountPrice : b.basePrice;
        return pB - pA;
      });
    }

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      products: formattedProducts
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product by Slug or ID
// @route   GET /api/products/:idOrSlug
// @access  Public
const getProductDetails = async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;

    const product = await prisma.product.findFirst({
      where: {
        OR: [
          { id: idOrSlug },
          { slug: idOrSlug.toLowerCase() }
        ]
      },
      include: {
        shop: {
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            banner: true,
            rating: true,
            email: true,
            phone: true,
            flatRate: true,
            freeShippingThreshold: true
          }
        },
        categories: {
          include: {
            category: { select: { id: true, name: true, slug: true } }
          }
        },
        variants: true
      }
    });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Fetch related products from same shop
    const relatedProducts = await prisma.product.findMany({
      where: {
        id: { not: product.id },
        shopId: product.shopId,
        isActive: true
      },
      include: {
        shop: { select: { id: true, name: true, slug: true, logo: true, rating: true, flatRate: true, freeShippingThreshold: true } },
        categories: { include: { category: { select: { id: true, name: true, slug: true } } } },
        variants: true
      },
      take: 4
    });

    // Fetch reviews
    const reviews = await prisma.review.findMany({
      where: { productId: product.id, isApproved: true },
      include: {
        customer: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const formattedReviews = reviews.map(r => ({
      ...r,
      _id: r.id,
      customerId: r.customer ? { ...r.customer, _id: r.customer.id } : null
    }));

    res.json({
      success: true,
      product: formatProduct(product),
      relatedProducts: relatedProducts.map(formatProduct),
      reviews: formattedReviews
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get products for Shop Admin
// @route   GET /api/products/admin/shop-products
// @access  Private (Shop Admin or Super Admin)
const getAdminProducts = async (req, res, next) => {
  try {
    const where = {};
    if (req.user.role === 'shop_admin') {
      const userShopId = req.user.shopId || req.user.shop?.id;
      if (!userShopId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: Shop Admin account is not associated with any shop'
        });
      }
      where.shopId = userShopId;
    } else if (req.user.role === 'super_admin' && req.query.shopId) {
      where.shopId = req.query.shopId;
    }

    const { search, category, page = 1, limit = 50 } = req.query;

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } }
      ];
    }

    if (category) {
      where.categories = {
        some: {
          categoryId: category
        }
      };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: {
          categories: {
            include: {
              category: { select: { id: true, name: true, slug: true } }
            }
          },
          shop: { select: { id: true, name: true, slug: true, flatRate: true, freeShippingThreshold: true } },
          variants: true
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
      products: products.map(formatProduct)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create product with optional variants
// @route   POST /api/products
// @access  Private (Shop Admin or Super Admin)
const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      categories,
      brand,
      tags,
      sku,
      basePrice,
      discountPrice,
      images,
      weight,
      dimensions,
      isFeatured,
      isActive,
      hasVariants,
      attributes,
      variants,
      totalStock
    } = req.body;

    let targetShopId;
    if (req.user.role === 'shop_admin') {
      targetShopId = req.user.shopId;
    } else {
      targetShopId = req.body.shopId;
    }

    if (!targetShopId) {
      return res.status(400).json({ success: false, message: 'Shop ID is required to create a product' });
    }

    if (!name || !sku || basePrice === undefined) {
      return res.status(400).json({ success: false, message: 'Product name, SKU, and basePrice are required' });
    }

    const cleanSku = sku.trim();

    // Existing SKU check within shop
    const existingSku = await prisma.product.findFirst({
      where: { shopId: targetShopId, sku: cleanSku }
    });
    if (existingSku) {
      return res.status(400).json({ success: false, message: `A product with SKU '${sku}' already exists in your shop` });
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);

    let calculatedStock = Number(totalStock) || 0;
    if (hasVariants && Array.isArray(variants) && variants.length > 0) {
      calculatedStock = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
    }

    const categoryIds = Array.isArray(categories) ? categories.map(c => typeof c === 'string' ? c : (c.id || c._id)).filter(Boolean) : [];

    const product = await prisma.product.create({
      data: {
        shopId: targetShopId,
        name,
        slug,
        description: description || '',
        brand: brand || '',
        tags: Array.isArray(tags) ? tags : [],
        sku: cleanSku,
        basePrice: Number(basePrice),
        discountPrice: (discountPrice !== undefined && discountPrice !== null && Number(discountPrice) > 0)
          ? Number(discountPrice)
          : Number(basePrice),
        images: Array.isArray(images) && images.length > 0 ? images : ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600'],
        weight: weight || '',
        dimensions: dimensions || '',
        isFeatured: Boolean(isFeatured),
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        hasVariants: Boolean(hasVariants),
        attributes: attributes || [],
        totalStock: calculatedStock,
        categories: {
          create: categoryIds.map(catId => ({
            categoryId: catId
          }))
        },
        variants: (hasVariants && Array.isArray(variants) && variants.length > 0) ? {
          create: variants.map(v => ({
            sku: (v.sku || `${cleanSku}-${Math.random().toString(36).substring(7)}`).trim(),
            attributeValues: v.attributeValues || {},
            price: Number(v.price || basePrice),
            discountPrice: Number(v.discountPrice || discountPrice || 0),
            stock: Number(v.stock) || 0,
            image: v.image || (images && images[0]) || null,
            isActive: v.isActive !== undefined ? Boolean(v.isActive) : true
          }))
        } : undefined
      },
      include: {
        categories: {
          include: { category: { select: { id: true, name: true, slug: true } } }
        },
        shop: { select: { id: true, name: true, slug: true, flatRate: true, freeShippingThreshold: true } },
        variants: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product: formatProduct(product)
    });

    broadcastLiveMetrics({ shopIds: [targetShopId] }).catch(err => console.error('[Socket Broadcast Error]:', err));
  } catch (error) {
    next(error);
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (Shop Admin or Super Admin)
const updateProduct = async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { variants: true }
    });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Data isolation check: Shop Admin can only update products belonging to their shop
    const userShopId = req.user.shopId || req.user.shop?.id;
    if (req.user.role === 'shop_admin') {
      if (!userShopId || product.shopId !== userShopId) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: Cannot edit another shop’s product'
        });
      }
    }

    const {
      name, description, categories, brand, tags, sku,
      basePrice, discountPrice, images, weight, dimensions,
      isFeatured, isActive, hasVariants, attributes, variants, totalStock
    } = req.body;

    const data = {};
    if (name !== undefined) data.name = name;
    if (description !== undefined) data.description = description;
    if (brand !== undefined) data.brand = brand;
    if (tags !== undefined) data.tags = Array.isArray(tags) ? tags : [];
    if (sku !== undefined) data.sku = sku.trim();
    if (basePrice !== undefined) data.basePrice = Number(basePrice);
    if (discountPrice !== undefined) {
      data.discountPrice = Number(discountPrice) > 0
        ? Number(discountPrice)
        : (data.basePrice !== undefined ? data.basePrice : product.basePrice);
    }
    if (images !== undefined) data.images = Array.isArray(images) ? images : [];
    if (weight !== undefined) data.weight = weight;
    if (dimensions !== undefined) data.dimensions = dimensions;
    if (isFeatured !== undefined) data.isFeatured = Boolean(isFeatured);
    if (isActive !== undefined) data.isActive = Boolean(isActive);
    if (hasVariants !== undefined) data.hasVariants = Boolean(hasVariants);
    if (attributes !== undefined) data.attributes = attributes;

    let newTotalStock = totalStock !== undefined ? Number(totalStock) : product.totalStock;

    if (hasVariants && Array.isArray(variants) && variants.length > 0) {
      newTotalStock = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
    }
    data.totalStock = newTotalStock;

    // Execute update in transaction if handling categories or variants
    const updated = await prisma.$transaction(async (tx) => {
      // If categories provided, sync them
      if (categories !== undefined) {
        await tx.productCategory.deleteMany({ where: { productId: product.id } });
        const categoryIds = Array.isArray(categories) ? categories.map(c => typeof c === 'string' ? c : (c.id || c._id)).filter(Boolean) : [];
        if (categoryIds.length > 0) {
          await tx.productCategory.createMany({
            data: categoryIds.map(catId => ({ productId: product.id, categoryId: catId }))
          });
        }
      }

      // If variants provided, replace variants
      if (variants !== undefined && Array.isArray(variants)) {
        await tx.productVariant.deleteMany({ where: { productId: product.id } });
        if (variants.length > 0) {
          await tx.productVariant.createMany({
            data: variants.map(v => ({
              productId: product.id,
              sku: (v.sku || `${product.sku}-${Math.random().toString(36).substring(7)}`).trim(),
              attributeValues: v.attributeValues || {},
              price: Number(v.price || data.basePrice || product.basePrice),
              discountPrice: Number(v.discountPrice || data.discountPrice || product.discountPrice || 0),
              stock: Number(v.stock) || 0,
              image: v.image || (data.images && data.images[0]) || (product.images && product.images[0]) || null,
              isActive: v.isActive !== undefined ? Boolean(v.isActive) : true
            }))
          });
        }
      }

      return tx.product.update({
        where: { id: product.id },
        data,
        include: {
          categories: {
            include: { category: { select: { id: true, name: true, slug: true } } }
          },
          shop: { select: { id: true, name: true, slug: true, flatRate: true, freeShippingThreshold: true } },
          variants: true
        }
      });
    });

    res.json({
      success: true,
      message: 'Product updated successfully',
      product: formatProduct(updated)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private (Shop Admin or Super Admin)
const deleteProduct = async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id }
    });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const userShopId = req.user.shopId || req.user.shop?.id;
    if (req.user.role === 'shop_admin') {
      if (!userShopId || product.shopId !== userShopId) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: Cannot delete another shop’s product'
        });
      }
    }

    await prisma.product.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProductDetails,
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct
};
