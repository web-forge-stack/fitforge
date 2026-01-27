const express = require('express');
const router = express.Router();
const foodController = require('../controllers/foodController');
const { authenticateToken } = require('../middleware/auth');

// All routes are protected
router.post('/', authenticateToken, foodController.logFood);
router.get('/', authenticateToken, foodController.getFoodLogs);
router.get('/summary', authenticateToken, foodController.getTodaySummary);
router.delete('/:id', authenticateToken, foodController.deleteFood);
router.put('/goal', authenticateToken, foodController.updateCalorieGoal);

module.exports = router;