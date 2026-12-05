const stationsService = require('../services/stations.service');

async function listStations(req, res, next) {
  try {
    const stations = await stationsService.listStations();
    return res.status(200).json({ stations });
  } catch (error) {
    return next(error);
  }
}

async function createStation(req, res, next) {
  try {
    const station = await stationsService.createStation(req.body);
    return res.status(201).json({ station });
  } catch (error) {
    return next(error);
  }
}

module.exports = { listStations, createStation };