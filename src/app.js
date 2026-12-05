const express = require('express');
const authRoutes = require('./routes/auth.routes');
const errorHandler = require('./middleware/errorHandler');
const usersRoutes = require('./routes/users.routes');
const app = express();

app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Smart Bike Rental API is running'
  });
});

app.use('/api/auth', authRoutes);

app.use('/api/users', usersRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: { message: 'Route not found' }
  });
});

app.use(errorHandler);

module.exports = app;