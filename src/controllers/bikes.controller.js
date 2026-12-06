const bikesService = require('../services/bikes.service');

async function listBikes(req, res, next) {
  try {
    const bikes = await bikesService.listBikes(req.query);
    return res.status(200).json({ bikes });
  } catch (error) {
    return next(error);
  }
}

async function createBike(req, res, next) {
  try {
    const bike = await bikesService.createBike(req.body);
    return res.status(201).json({ bike });
  } catch (error) {
    return next(error);
  }
}

async function updateBikeStatus(req, res, next) {
  try {
    const bike = await bikesService.updateBikeStatus(
      req.params.id,
      req.body
    );

    return res.status(200).json({ bike });
  } catch (error) {
    return next(error);
  }
}

async function getLockStatus(req, res, next) {
  try {
    const bike = await bikesService.getLockStatus(req.params.id);
    return res.status(200).json({ bike });
  } catch (error) {
    return next(error);
  }
}

async function updateBikeLocation(req, res, next) {
  try {
    const bike = await bikesService.updateBikeLocation(
      req.params.id,
      req.body
    );

    return res.status(200).json({ bike });
  } catch (error) {
    return next(error);
  }
}

async function getBikeLocation(req, res, next) {
  try {
    const bike = await bikesService.getBikeLocation(req.params.id);
    return res.status(200).json({ bike });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listBikes,
  createBike,
  updateBikeStatus,
  getLockStatus,
  updateBikeLocation,
  getBikeLocation
};