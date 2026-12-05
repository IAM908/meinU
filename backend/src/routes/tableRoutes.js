const express = require('express');
const router = express.Router();
const {
  getTable,
  getTables,
  createTable,
  deleteTable,
} = require('../controllers/tableController');
const { verifyToken, requireRoles } = require('../middlewares/authMiddleware');

router.get('/', verifyToken, requireRoles('admin', 'waiter'), getTables);
router.get('/:tableId', getTable);
router.post('/', verifyToken, requireRoles('admin'), createTable);
router.delete('/:tableId', verifyToken, requireRoles('admin'), deleteTable);

module.exports = router;