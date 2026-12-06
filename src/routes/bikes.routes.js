const express = require('express');
const bikesController = require('../controllers/bikes.controller');
const { authenticate, authorize } = require('../middleware/auth');
const deviceAuth = require('../middleware/deviceAuth');

const router = express.Router();

// Devices authenticate using x-device-key.
router.get(
  '/:id/lock-status',
  deviceAuth,
  bikesController.getLockStatus
);

// The remaining routes require a user JWT.
router.use(authenticate);

router.get('/', bikesController.listBikes);

router.post(
  '/',
  authorize('admin'),
  bikesController.createBike
);

router.patch(
  '/:id/status',
  authorize('admin'),
  bikesController.updateBikeStatus
);

module.exports = router;