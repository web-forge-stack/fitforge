const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticateToken } = require('../middleware/auth');

// Protected routes
router.get('/profile', authenticateToken, userController.getProfile);
router.put('/profile', authenticateToken, userController.updateProfile);
router.post('/onboarding', authenticateToken, userController.completeOnboarding);
router.get('/stats', authenticateToken, userController.getStats);

module.exports = router;