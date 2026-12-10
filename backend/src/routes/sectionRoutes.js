const express = require('express');
const router = express.Router();
const {
  getPublicSections,
  getAllSectionsAdmin,
  getSectionById,
  createSection,
  updateSection,
  deleteSection,
  toggleSectionStatus,
  reorderSections
} = require('../controllers/sectionController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Public route for HomePage
router.get('/', getPublicSections);

// Super Admin protected routes
router.use(protect);
router.use(authorize('super_admin'));

router.get('/admin', getAllSectionsAdmin);
router.post('/', createSection);
router.patch('/reorder', reorderSections);
router.get('/:id', getSectionById);
router.put('/:id', updateSection);
router.delete('/:id', deleteSection);
router.patch('/:id/toggle', toggleSectionStatus);

module.exports = router;
