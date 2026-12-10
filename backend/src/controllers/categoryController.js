const prisma = require('../config/prisma');

const formatCategory = (c) => ({
  ...c,
  _id: c.id,
  parentId: c.parent ? { ...c.parent, _id: c.parent.id } : (c.parentId ? c.parentId : null),
  shopId: c.shop ? { ...c.shop, _id: c.shop.id } : (c.shopId ? c.shopId : null)
});

// @desc    Get all categories (hierarchical or flat)
// @route   GET /api/categories
// @access  Public
const getCategories = async (req, res, next) => {
  try {
    const { shopId, isGlobal } = req.query;
    const where = { isActive: true };

    if (shopId) {
      // Include both shop-specific categories and global categories
      where.OR = [{ shopId }, { isGlobal: true }];
    } else if (isGlobal !== undefined) {
      where.isGlobal = isGlobal === 'true';
    }

    const categories = await prisma.category.findMany({
      where,
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        shop: { select: { id: true, name: true, slug: true } },
        _count: { select: { products: true } }
      },
      orderBy: [{ order: 'asc' }, { name: 'asc' }]
    });

    res.json({
      success: true,
      count: categories.length,
      categories: categories.map(formatCategory)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all categories for admin (including inactive)
// @route   GET /api/categories/admin/all
// @access  Private (Shop Admin or Super Admin)
const getAdminCategories = async (req, res, next) => {
  try {
    const where = {};
    const userShopId = req.user.shopId || req.user.shop?.id;
    if (req.user.role === 'shop_admin') {
      // Shop admin sees global categories plus their own shop categories
      where.OR = userShopId ? [{ shopId: userShopId }, { isGlobal: true }] : [{ isGlobal: true }];
    } else if (req.query.shopId) {
      where.shopId = req.query.shopId;
    }

    const categories = await prisma.category.findMany({
      where,
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        shop: { select: { id: true, name: true, slug: true } },
        _count: { select: { products: true } }
      },
      orderBy: [{ order: 'asc' }, { name: 'asc' }]
    });

    res.json({
      success: true,
      categories: categories.map(formatCategory)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create category
// @route   POST /api/categories
// @access  Private (Shop Admin or Super Admin)
const createCategory = async (req, res, next) => {
  try {
    const { name, description, image, parentId, shopId, order, isActive, isGlobal: reqIsGlobal } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const userShopId = req.user.shopId || req.user.shop?.id;
    let assignedShopId = null;
    let isGlobal = true;

    if (req.user.role === 'super_admin') {
      if (reqIsGlobal !== undefined) {
        isGlobal = Boolean(reqIsGlobal);
        assignedShopId = isGlobal ? null : (shopId || null);
      } else {
        assignedShopId = shopId || null;
        isGlobal = !assignedShopId;
      }
    } else if (req.user.role === 'shop_admin') {
      // Shop admin has full access to create global or shop categories
      if (reqIsGlobal === false || reqIsGlobal === 'false') {
        isGlobal = false;
        assignedShopId = userShopId;
      } else {
        isGlobal = true;
        assignedShopId = null;
      }
    }

    const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    let slug = baseSlug;
    let counter = 1;
    while (await prisma.category.findFirst({ where: { slug, shopId: assignedShopId } })) {
      slug = `${baseSlug}-${counter++}`;
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description: description || '',
        image: image || 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=400',
        parentId: parentId || null,
        shopId: assignedShopId,
        isGlobal,
        order: order ? Number(order) : 0,
        isActive: isActive !== undefined ? Boolean(isActive) : true
      },
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        shop: { select: { id: true, name: true, slug: true } }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      category: formatCategory(category)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update category
// @route   PUT /api/categories/:id
// @access  Private (Shop Admin or Super Admin)
const updateCategory = async (req, res, next) => {
  try {
    const category = await prisma.category.findUnique({
      where: { id: req.params.id }
    });

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const userShopId = req.user.shopId || req.user.shop?.id;
    // Role check: Shop admin can edit global categories and their own shop categories, but not another shop's categories
    if (req.user.role === 'shop_admin') {
      if (category.shopId && category.shopId !== userShopId) {
        return res.status(403).json({ success: false, message: 'Permission denied to edit this category' });
      }
    }

    const { name, description, image, parentId, order, isActive, isGlobal: reqIsGlobal } = req.body;
    const data = {};

    if (name) {
      data.name = name;
      const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      let slug = baseSlug;
      let counter = 1;
      while (await prisma.category.findFirst({
        where: {
          slug,
          shopId: category.shopId,
          NOT: { id: category.id }
        }
      })) {
        slug = `${baseSlug}-${counter++}`;
      }
      data.slug = slug;
    }
    if (description !== undefined) data.description = description;
    if (image !== undefined) data.image = image;
    if (parentId !== undefined) data.parentId = parentId || null;
    if (order !== undefined) data.order = Number(order);
    if (isActive !== undefined) data.isActive = Boolean(isActive);
    if (reqIsGlobal !== undefined) {
      data.isGlobal = Boolean(reqIsGlobal);
      if (data.isGlobal) {
        data.shopId = null;
      } else if (req.user.role === 'shop_admin' && !category.shopId) {
        data.shopId = userShopId;
      }
    }

    const updated = await prisma.category.update({
      where: { id: req.params.id },
      data,
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        shop: { select: { id: true, name: true, slug: true } }
      }
    });

    res.json({
      success: true,
      message: 'Category updated successfully',
      category: formatCategory(updated)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete category
// @route   DELETE /api/categories/:id
// @access  Private (Shop Admin or Super Admin)
const deleteCategory = async (req, res, next) => {
  try {
    const category = await prisma.category.findUnique({
      where: { id: req.params.id }
    });

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const userShopId = req.user.shopId || req.user.shop?.id;
    // Role check: Shop admin can delete global categories and their own shop categories, but not another shop's categories
    if (req.user.role === 'shop_admin') {
      if (category.shopId && category.shopId !== userShopId) {
        return res.status(403).json({ success: false, message: 'Permission denied to delete this category' });
      }
    }

    await prisma.category.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory
};
