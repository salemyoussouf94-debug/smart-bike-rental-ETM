const walletsService = require('../services/wallets.service');

async function getWallet(req, res, next) {
  try {
    const wallet = await walletsService.getWallet(req.user.userId);
    return res.status(200).json({ wallet });
  } catch (error) {
    return next(error);
  }
}

async function payCharge(req, res, next) {
  try {
    const result = await walletsService.payCharge(
      req.user.userId,
      req.params.id
    );

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

async function demoTopUp(req, res, next) {
  try {
    const result = await walletsService.demoTopUp(
      req.user.userId,
      req.body
    );

    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getWallet,
  payCharge,
  demoTopUp
};