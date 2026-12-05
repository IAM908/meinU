const express = require('express');
const router = express.Router();
const {
    getMenuByRestaurant,
    getMyMenu,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem
} = require('../controllers/menuController');
const { verifyToken, requireRoles } = require('../middlewares/authMiddleware');

router.get('/my-menu', verifyToken, requireRoles('admin', 'waiter', 'kitchen'), getMyMenu);
router.get('/:restaurantId', getMenuByRestaurant);
router.post('/', verifyToken, requireRoles('admin'), createMenuItem);
router.patch('/:itemId', verifyToken, requireRoles('admin'), updateMenuItem);
router.delete('/:itemId', verifyToken, requireRoles('admin'), deleteMenuItem);

module.exports = router;