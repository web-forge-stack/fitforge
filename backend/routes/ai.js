const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { authenticateToken } = require('../middleware/auth');

// Protected routes
router.post('/generate-workout', authenticateToken, aiController.generateWorkout);

module.exports = router;