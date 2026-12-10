const prisma = require('../config/prisma');

const DEFAULT_SECTIONS = [
  {
    title: 'Discover Multi-Shop Brands & Unified Checkout',
    subtitle: 'Browse hand-picked independent electronics, contemporary apparel, and local specialty stores.',
    type: 'hero_banner',
    sortOrder: 1,
    isActive: true,
    content: {
      badgeText: 'Multi-Shop E-Commerce Redefined',
      imageUrl: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1600',
      cta1Text: 'Explore Products',
      cta1Link: '/products',
      cta2Text: 'View Verified Shops',
      cta2Link: '/shops'
    }
  },
  {
    title: 'Why Choose ShopOn Marketplace',
    subtitle: 'Designed for seamless shopping across independent verified merchants',
    type: 'features_grid',
    sortOrder: 2,
    isActive: true,
    content: {
      features: [
        { title: 'Independent Verified Stores', desc: 'Direct merchant fulfillment & inventory', icon: 'ShieldCheck' },
        { title: 'Unified Single Checkout', desc: 'Combine products from multiple shops into one cart', icon: 'ShoppingBag' },
        { title: 'Live Telemetry & Tracking', desc: 'Instant real-time order status streamed via Socket.io', icon: 'Radio' },
        { title: 'Customer Care & Helpline', desc: 'Centralized support and immediate dispute resolution', icon: 'Headphones' }
      ]
    }
  },
  {
    title: 'Featured Categories',
    subtitle: 'Explore curated collections platform-wide',
    type: 'categories',
    sortOrder: 3,
    isActive: true,
    content: {
      limit: 4
    }
  },
  {
    title: 'Featured Independent Shops',
    subtitle: 'Each merchant operates independently with isolated inventory & shipping',
    type: 'featured_shops',
    sortOrder: 4,
    isActive: true,
    content: {
      limit: 4
    }
  },
  {
    title: 'Super Saver Season Sale',
    subtitle: 'Enjoy up to 40% OFF on trending gadgets and latest fashion apparel with unified coupons.',
    type: 'promo_banner',
    sortOrder: 5,
    isActive: true,
    content: {
      badgeText: 'Limited Time Deal',
      discountText: 'UP TO 40% OFF',
      imageUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1600',
      ctaText: 'Claim Coupons',
      ctaLink: '/coupons'
    }
  },
  {
    title: 'Trending & Featured Products',
    subtitle: 'Multi-variant options with real-time stock & pricing',
    type: 'featured_products',
    sortOrder: 6,
    isActive: true,
    content: {
      limit: 8,
      filter: 'featured'
    }
  }
];

/**
 * Seed default sections if table is empty
 */
const ensureDefaultSections = async () => {
  const count = await prisma.section.count();
  if (count === 0) {
    for (const sec of DEFAULT_SECTIONS) {
      await prisma.section.create({ data: sec });
    }
  }
};

// @desc    Get all active sections for public / homepage
// @route   GET /api/sections
// @access  Public
const getPublicSections = async (req, res, next) => {
  try {
    await ensureDefaultSections();
    const sections = await prisma.section.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }]
    });

    res.json({
      success: true,
      count: sections.length,
      sections: sections.map(s => ({ ...s, _id: s.id }))
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all sections for Super Admin management
// @route   GET /api/sections/admin
// @access  Private (Super Admin)
const getAllSectionsAdmin = async (req, res, next) => {
  try {
    await ensureDefaultSections();
    const sections = await prisma.section.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }]
    });

    res.json({
      success: true,
      count: sections.length,
      sections: sections.map(s => ({ ...s, _id: s.id }))
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single section
// @route   GET /api/sections/:id
// @access  Private (Super Admin)
const getSectionById = async (req, res, next) => {
  try {
    const section = await prisma.section.findUnique({
      where: { id: req.params.id }
    });

    if (!section) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }

    res.json({
      success: true,
      section: { ...section, _id: section.id }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new section dynamically
// @route   POST /api/sections
// @access  Private (Super Admin)
const createSection = async (req, res, next) => {
  try {
    const { title, subtitle, type, content, sortOrder, isActive } = req.body;

    if (!title || !type) {
      return res.status(400).json({
        success: false,
        message: 'Title and type are required'
      });
    }

    // Determine default sortOrder if not provided
    let finalSortOrder = sortOrder;
    if (finalSortOrder === undefined || finalSortOrder === null) {
      const maxOrder = await prisma.section.aggregate({
        _max: { sortOrder: true }
      });
      finalSortOrder = (maxOrder._max.sortOrder || 0) + 1;
    }

    const section = await prisma.section.create({
      data: {
        title,
        subtitle: subtitle || null,
        type,
        content: content || {},
        sortOrder: Number(finalSortOrder),
        isActive: isActive !== undefined ? Boolean(isActive) : true
      }
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        userName: req.user.name,
        userRole: 'super_admin',
        action: 'CREATE_SECTION',
        resource: 'Section',
        details: { sectionId: section.id, title: section.title, type: section.type }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Section created successfully',
      section: { ...section, _id: section.id }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update section
// @route   PUT /api/sections/:id
// @access  Private (Super Admin)
const updateSection = async (req, res, next) => {
  try {
    const { title, subtitle, type, content, sortOrder, isActive } = req.body;

    const existing = await prisma.section.findUnique({
      where: { id: req.params.id }
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }

    const updated = await prisma.section.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined && { title }),
        ...(subtitle !== undefined && { subtitle }),
        ...(type !== undefined && { type }),
        ...(content !== undefined && { content }),
        ...(sortOrder !== undefined && { sortOrder: Number(sortOrder) }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) })
      }
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        userName: req.user.name,
        userRole: 'super_admin',
        action: 'UPDATE_SECTION',
        resource: 'Section',
        details: { sectionId: updated.id, title: updated.title }
      }
    });

    res.json({
      success: true,
      message: 'Section updated successfully',
      section: { ...updated, _id: updated.id }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete section dynamically
// @route   DELETE /api/sections/:id
// @access  Private (Super Admin)
const deleteSection = async (req, res, next) => {
  try {
    const existing = await prisma.section.findUnique({
      where: { id: req.params.id }
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }

    await prisma.section.delete({
      where: { id: req.params.id }
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        userName: req.user.name,
        userRole: 'super_admin',
        action: 'DELETE_SECTION',
        resource: 'Section',
        details: { sectionId: req.params.id, title: existing.title, type: existing.type }
      }
    });

    res.json({
      success: true,
      message: `Section "${existing.title}" deleted successfully`
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle section status (active / inactive)
// @route   PATCH /api/sections/:id/toggle
// @access  Private (Super Admin)
const toggleSectionStatus = async (req, res, next) => {
  try {
    const existing = await prisma.section.findUnique({
      where: { id: req.params.id }
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }

    const updated = await prisma.section.update({
      where: { id: req.params.id },
      data: { isActive: !existing.isActive }
    });

    res.json({
      success: true,
      message: `Section ${updated.isActive ? 'activated' : 'deactivated'} successfully`,
      section: { ...updated, _id: updated.id }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reorder sections in batch
// @route   PATCH /api/sections/reorder
// @access  Private (Super Admin)
const reorderSections = async (req, res, next) => {
  try {
    const { orders } = req.body; // Array of { id, sortOrder }

    if (!Array.isArray(orders)) {
      return res.status(400).json({ success: false, message: 'Orders array is required' });
    }

    for (const item of orders) {
      if (item.id && item.sortOrder !== undefined) {
        await prisma.section.update({
          where: { id: item.id },
          data: { sortOrder: Number(item.sortOrder) }
        });
      }
    }

    res.json({
      success: true,
      message: 'Sections reordered successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicSections,
  getAllSectionsAdmin,
  getSectionById,
  createSection,
  updateSection,
  deleteSection,
  toggleSectionStatus,
  reorderSections
};
