const prisma = require('../config/prisma');

// @desc    Get platform settings
// @route   GET /api/settings
// @access  Public
const getSettings = async (req, res, next) => {
  try {
    let settings = await prisma.setting.findFirst();
    if (!settings) {
      settings = await prisma.setting.create({
        data: {}
      });
    }

    res.json({
      success: true,
      settings: {
        ...settings,
        _id: settings.id
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update platform settings
// @route   PUT /api/settings
// @access  Private (Super Admin)
const updateSettings = async (req, res, next) => {
  try {
    let settings = await prisma.setting.findFirst();

    const allowedFields = [
      'siteName', 'siteLogo', 'currency', 'currencySymbol',
      'taxRatePercentage', 'defaultShippingFee', 'freeShippingThreshold',
      'contactEmail', 'contactPhone', 'enableCOD', 'enableOnlineSandbox',
      'announcementBanner', 'heroBanners'
    ];

    const data = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        if (key === 'taxRatePercentage' || key === 'defaultShippingFee' || key === 'freeShippingThreshold') {
          data[key] = Number(req.body[key]);
        } else if (key === 'enableCOD' || key === 'enableOnlineSandbox') {
          data[key] = Boolean(req.body[key]);
        } else {
          data[key] = req.body[key];
        }
      }
    }

    let updated;
    if (!settings) {
      updated = await prisma.setting.create({
        data
      });
    } else {
      updated = await prisma.setting.update({
        where: { id: settings.id },
        data
      });
    }

    res.json({
      success: true,
      message: 'Platform settings updated successfully',
      settings: {
        ...updated,
        _id: updated.id
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSettings,
  updateSettings
};
