const express = require('express');

const reportsController = require('../controllers/reports.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  authorize('rider'),
  reportsController.createReport
);

router.get(
  '/',
  authorize('admin'),
  reportsController.listReports
);

module.exports = router;