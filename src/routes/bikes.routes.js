const express = require('express');

const bikesController = require('../controllers/bikes.controller');
const rentalsController = require('../controllers/rentals.controller');
const { authenticate, authorize } = require('../middleware/auth');
const deviceAuth = require('../middleware/deviceAuth');

const router = express.Router();

// Device endpoints require a device key.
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

// All routes below require a user JWT.
router.use(authenticate);

router.get('/', bikesController.listBikes);

router.get(
  '/:id/location',
  bikesController.getBikeLocation
);

// Riders can unlock a bike and start a rental.
router.post(
  '/:id/unlock',
  authorize('rider'),
  rentalsController.unlockBike
);

// Admins can create bikes and update their status.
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