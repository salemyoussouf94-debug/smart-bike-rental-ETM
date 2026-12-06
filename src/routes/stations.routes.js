const express = require('express');
const stationsController = require('../controllers/stations.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', stationsController.listStations);
router.post('/', authorize('admin'), stationsController.createStation);

module.exports = router;