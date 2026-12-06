const express = require('express');

const walletsController = require('../controllers/wallets.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);
router.use(authorize('rider'));

router.get('/me', walletsController.getWallet);

router.post(
  '/me/charges/:id/pay',
  walletsController.payCharge
);

router.post(
  '/me/demo-top-up',
  walletsController.demoTopUp
);

module.exports = router;