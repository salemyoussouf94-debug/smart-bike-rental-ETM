const express = require('express');
const bikesController = require('../controllers/bikes.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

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