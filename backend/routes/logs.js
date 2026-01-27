const express = require('express');
const router = express.Router();
const logController = require('../controllers/logController');
const { authenticateToken } = require('../middleware/auth');

// All routes are protected
router.post('/workout', authenticateToken, logController.logWorkout);
router.get('/workout', authenticateToken, logController.getWorkoutLogs);
router.post('/weight', authenticateToken, logController.logWeight);
router.get('/weight', authenticateToken, logController.getWeightLogs);

module.exports = router;