const express = require('express');
const router = express.Router();
const workoutController = require('../controllers/workoutController');
const { authenticateToken } = require('../middleware/auth');

// Public routes
router.get('/', workoutController.getAllWorkouts);
router.get('/:id', workoutController.getWorkoutById);

// Protected routes
router.get('/user/custom', authenticateToken, workoutController.getUserWorkouts);
router.get('/user/ai', authenticateToken, workoutController.getAIWorkouts);
router.post('/', authenticateToken, workoutController.createWorkout);
router.delete('/:id', authenticateToken, workoutController.deleteWorkout);

module.exports = router;