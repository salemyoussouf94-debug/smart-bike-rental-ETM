// Vercel invokes this function for /api/*.
const app = require('../src/app');

module.exports = (req, res) => {
  // API responses may contain private rider or administrator information.
  res.setHeader('Cache-Control', 'private, no-store');
  return app(req, res);
};
