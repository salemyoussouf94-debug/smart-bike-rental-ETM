// Use jsonwebtoken to verify a Bearer token using JWT_SECRET.
// authenticate(req, res, next): return 401 for missing or invalid tokens.
// Require a user ID in the sub claim and a rider or admin role.
// Store the verified user ID and role in req.user.
// authorize(...roles): return 403 if the user's role is not allowed.
// Export authenticate and authorize using CommonJS.
// Never use a fallback JWT secret.
const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  const authorization = req.get('Authorization');
  const match = typeof authorization === 'string'
    ? authorization.match(/^Bearer\s+(\S+)$/i)
    : null;

  const secret = process.env.JWT_SECRET;
  if (!match || !secret) {
    return res.sendStatus(401);
  }

  try {
    const payload = jwt.verify(match[1], secret, {
      algorithms: ['HS256'],
    });

    if (
      !payload ||
      typeof payload !== 'object' ||
      Array.isArray(payload) ||
      !/^\d+$/.test(String(payload.sub))
    ) {
      return res.sendStatus(401);
    }

    const userId = Number(payload.sub);
    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0 ||
      !['rider', 'admin'].includes(payload.role)
    ) {
      return res.sendStatus(401);
    }

    req.user = { userId, role: payload.role };
    return next();
  } catch {
    return res.sendStatus(401);
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.sendStatus(401);
    }

    if (!roles.includes(req.user.role)) {
      return res.sendStatus(403);
    }

    return next();
  };
}

module.exports = { authenticate, authorize };