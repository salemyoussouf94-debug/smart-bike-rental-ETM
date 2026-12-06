const rentalsService = require('../services/rentals.service');

async function unlockBike(req, res, next) {
  try {
    const result = await rentalsService.unlockBike(
      req.user.userId,
      req.params.id,
      req.body
    );

    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
}

async function getRentalHistory(req, res, next) {
  try {
    const rentals = await rentalsService.getRentalHistory(
      req.user.userId
    );

    return res.status(200).json({ rentals });
  } catch (error) {
    return next(error);
  }
}

async function endRental(req, res, next) {
  try {
    const result = await rentalsService.endRental(
      req.user.userId,
      req.params.id,
      req.body
    );

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  unlockBike,
  getRentalHistory,
  endRental
};