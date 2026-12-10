const express = require('express');
const router = express.Router();
const {
  getUsers,
  createUser,
  updateUser,
  getUserOrders
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('super_admin'));

router.route('/')
  .get(getUsers)
  .post(createUser);

router.route('/:id')
  .put(updateUser);

router.route('/:id/orders')
  .get(getUserOrders);

module.exports = router;

