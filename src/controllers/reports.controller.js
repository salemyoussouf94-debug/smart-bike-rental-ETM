const reportsService = require('../services/reports.service');

async function createReport(req, res, next) {
  try {
    const report = await reportsService.createReport(
      req.user.userId,
      req.body
    );

    return res.status(201).json({ report });
  } catch (error) {
    return next(error);
  }
}

async function listReports(req, res, next) {
  try {
    const reports = await reportsService.listReports(req.query);

    return res.status(200).json({ reports });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createReport,
  listReports
};