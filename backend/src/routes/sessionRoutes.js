const express = require('express');
const router = express.Router();
const {
  requestActivation,
  activateTable,
  joinSession,
  closeSession,
} = require('../controllers/sessionController');

router.post('/request/:tableId', requestActivation);
router.post('/activate/:tableId', activateTable);
router.post('/join/:tableId', joinSession);
router.post('/:sessionId/close', closeSession);

module.exports = router;