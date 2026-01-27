const pool = require('../config/db');

// Get all workouts
exports.getAllWorkouts = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT w.*, 
        (SELECT COUNT(*) FROM workout_exercises WHERE workout_id = w.id) as exercise_count
       FROM workouts w
       WHERE w.is_custom = false OR w.created_by IS NULL
       ORDER BY w.name`
    );
    
    res.json({
      success: true,
      workouts: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch workouts',
      error: error.message 
    });
  }
};

// Get user's custom workouts
exports.getUserWorkouts = async (req, res) => {
  try {
    const userId = req.user.sub;
    
    const result = await pool.query(
      `SELECT w.*, 
        (SELECT COUNT(*) FROM workout_exercises WHERE workout_id = w.id) as exercise_count
       FROM workouts w
       WHERE w.created_by = $1 AND w.is_custom = true
       ORDER BY w.created_at DESC`,
      [userId]
    );
    
    res.json({
      success: true,
      workouts: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch user workouts',
      error: error.message 
    });
  }
};

// Get user's AI-generated workouts
exports.getAIWorkouts = async (req, res) => {
  try {
    const userId = req.user.sub;
    
    const result = await pool.query(
      `SELECT w.*, 
        (SELECT COUNT(*) FROM workout_exercises WHERE workout_id = w.id) as exercise_count
       FROM workouts w
       WHERE w.created_by = $1 AND w.is_ai_generated = true
       ORDER BY w.created_at DESC`,
      [userId]
    );
    
    res.json({
      success: true,
      workouts: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch AI workouts',
      error: error.message 
    });
  }
};

// Get workout by ID with exercises
exports.getWorkoutById = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get workout details
    const workoutResult = await pool.query(
      'SELECT * FROM workouts WHERE id = $1',
      [id]
    );
    
    if (workoutResult.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Workout not found' 
      });
    }
    
    // Get exercises for this workout
    const exercisesResult = await pool.query(
      `SELECT e.*, we.sets, we.reps, we.rest_seconds, we.order_index
       FROM exercises e
       JOIN workout_exercises we ON e.id = we.exercise_id
       WHERE we.workout_id = $1
       ORDER BY we.order_index`,
      [id]
    );
    
    const workout = workoutResult.rows[0];
    workout.exercises = exercisesResult.rows;
    
    res.json({
      success: true,
      workout
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch workout',
      error: error.message 
    });
  }
};

// Create custom workout
exports.createWorkout = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { name, type, difficulty, duration, exercises } = req.body;
    
    if (!name || !exercises || exercises.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Workout name and exercises are required' 
      });
    }
    
    // Insert workout
    const workoutResult = await pool.query(
      `INSERT INTO workouts (name, type, difficulty, duration, created_by, is_custom, is_ai_generated)
       VALUES ($1, $2, $3, $4, $5, true, false)
       RETURNING *`,
      [name, type, difficulty, duration, userId]
    );
    
    const workout = workoutResult.rows[0];
    
    // Insert workout exercises
    for (let i = 0; i < exercises.length; i++) {
      const ex = exercises[i];
      await pool.query(
        `INSERT INTO workout_exercises (workout_id, exercise_id, sets, reps, rest_seconds, order_index)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [workout.id, ex.exercise_id, ex.sets, ex.reps, ex.rest_seconds, i]
      );
    }
    
    res.status(201).json({
      success: true,
      message: 'Workout created successfully',
      workout
    });
  } catch (error) {
    console.error('Create workout error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to create workout',
      error: error.message 
    });
  }
};

// Delete custom workout
exports.deleteWorkout = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { id } = req.params;
    
    // Check if workout belongs to user
    const checkResult = await pool.query(
      'SELECT id FROM workouts WHERE id = $1 AND created_by = $2',
      [id, userId]
    );
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Workout not found or unauthorized' 
      });
    }
    
    // Delete workout (cascade will delete workout_exercises)
    await pool.query('DELETE FROM workouts WHERE id = $1', [id]);
    
    res.json({
      success: true,
      message: 'Workout deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete workout',
      error: error.message 
    });
  }
};