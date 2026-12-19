const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const stationsRoutes = require('./routes/stations.routes');
const bikesRoutes = require('./routes/bikes.routes');
const rentalsRoutes = require('./routes/rentals.routes');
const walletsRoutes = require('./routes/wallets.routes');
const reportsRoutes = require('./routes/reports.routes');
const adminRoutes = require('./routes/admin.routes');

const errorHandler = require('./middleware/errorHandler');

const app = express();
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'http://localhost:4173'
  ]
}));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  return res.status(200).json({
    status: 'ok',
    message: 'Smart Bike Rental API is running'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/stations', stationsRoutes);
app.use('/api/bikes', bikesRoutes);
app.use('/api/rentals', rentalsRoutes);
app.use('/api/wallets', walletsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  return res.status(404).json({
    error: {
      message: 'Route not found'
    }
  });
});

app.use(errorHandler);

module.exports = app;