const crypto = require('crypto');

function deviceAuth(req, res, next) {
  const expectedKey = process.env.DEVICE_KEY;

  if (!expectedKey) {
    return res.status(500).json({
      error: { message: 'Device authentication is not configured' }
    });
  }

  const suppliedKey = req.get('x-device-key');

  if (typeof suppliedKey !== 'string' || suppliedKey.length === 0) {
    return res.status(401).json({
      error: { message: 'Invalid or missing device key' }
    });
  }

  const expectedHash = crypto
    .createHash('sha256')
    .update(expectedKey)
    .digest();

  const suppliedHash = crypto
    .createHash('sha256')
    .update(suppliedKey)
    .digest();

  if (!crypto.timingSafeEqual(expectedHash, suppliedHash)) {
    return res.status(401).json({
      error: { message: 'Invalid or missing device key' }
    });
  }

  return next();
}

module.exports = deviceAuth;