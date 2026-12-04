const express = require('express');
const router = express.Router();
const { registerRestaurant, login, createStaff } = require('../controllers/authController');
const { verifyToken, requireRoles } = require('../middlewares/authMiddleware');

router.post('/register', registerRestaurant);
router.post('/login', login);
router.post('/staff', verifyToken, requireRoles('admin'), createStaff);

module.exports = router;