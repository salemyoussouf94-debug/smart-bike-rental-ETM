const express = require('express');
const usersController = require('../controllers/users.controller');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/me', usersController.getProfile);
router.patch('/me', usersController.updateProfile);
router.get('/me/stats', usersController.getStats);

module.exports = router;