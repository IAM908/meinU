const express = require('express');
const router = express.Router();
const {
    getMyRestaurant,
    updateMyRestaurant
} = require('../controllers/restaurantController');
const { verifyToken, requireRoles } = require('../middlewares/authMiddleware');

router.get('/me', verifyToken, requireRoles('admin', 'waiter', 'kitchen'), getMyRestaurant);
router.patch('/me', verifyToken, requireRoles('admin'), updateMyRestaurant);

module.exports = router;