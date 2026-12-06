const adminService = require('../services/admin.service');

async function getAdminStats(req, res, next) {
  try {
    const stats = await adminService.getAdminStats();

    return res.status(200).json({ stats });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAdminStats
};