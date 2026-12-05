const usersService = require('../services/users.service');

async function getProfile(req, res, next) {
  try {
    const user = await usersService.getProfile(req.user.userId);
    return res.status(200).json({ user });
  } catch (error) {
    return next(error);
  }
}

async function updateProfile(req, res, next) {
  try {
    const user = await usersService.updateProfile(
      req.user.userId,
      req.body
    );
    return res.status(200).json({ user });
  } catch (error) {
    return next(error);
  }
}

async function getStats(req, res, next) {
  try {
    const stats = await usersService.getStats(req.user.userId);
    return res.status(200).json({ stats });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getProfile, updateProfile, getStats };