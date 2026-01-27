const express = require('express');
const router = express.Router();
const exerciseController = require('../controllers/exerciseController');

router.get('/', exerciseController.getAllExercises);
router.get('/muscle/:muscle', exerciseController.getExercisesByMuscle);

module.exports = router;