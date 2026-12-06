const express = require('express');

const bikesController = require('../controllers/bikes.controller');
const { authenticate, authorize } = require('../middleware/auth');
const deviceAuth = require('../middleware/deviceAuth');

const router = express.Router();

// Device endpoints use the device key.
router.get(
  '/:id/lock-status',
  deviceAuth,
  bikesController.getLockStatus
);

router.post(
  '/:id/location',
  deviceAuth,
  bikesController.updateBikeLocation
);

// The endpoints below require a user JWT.
router.use(authenticate);

router.get('/', bikesController.listBikes);

router.get(
  '/:id/location',
  bikesController.getBikeLocation
);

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