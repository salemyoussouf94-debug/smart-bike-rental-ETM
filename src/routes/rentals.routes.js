const express = require('express');

const rentalsController = require('../controllers/rentals.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.use(authorize('rider'));

router.get('/history', rentalsController.getRentalHistory);

router.post('/:id/end', rentalsController.endRental);

module.exports = router;