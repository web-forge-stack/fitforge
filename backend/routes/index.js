const express = require('express');
const router = express.Router();

// Import routes
const authRoutes = require('./auth');
const userRoutes = require('./users');
const workoutRoutes = require('./workouts');
const exerciseRoutes = require('./exercises');
const logRoutes = require('./logs');
const aiRoutes = require('./ai');
const foodRoutes = require('./food');

// Use routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/workouts', workoutRoutes);
router.use('/exercises', exerciseRoutes);
router.use('/logs', logRoutes);
router.use('/ai', aiRoutes);
router.use('/food', foodRoutes);

// Health check
router.get('/health', (req, res) => {
  res.json({ 
    status: 'API is running', 
    service: 'FitForge',
    timestamp: new Date().toISOString() 
  });
});

module.exports = router;