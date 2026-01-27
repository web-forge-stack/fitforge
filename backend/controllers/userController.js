const pool = require('../config/db');

exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.sub;
    
    const result = await pool.query(
      'SELECT id, email, name, age, height, weight, fitness_goal, created_at FROM users WHERE id = $1',
      [userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    res.json({
      success: true,
      user: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch profile',
      error: error.message 
    });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { name, age, height, weight, fitness_goal } = req.body;
    
    const result = await pool.query(
      `UPDATE users 
       SET name = COALESCE($1, name), 
           age = COALESCE($2, age), 
           height = COALESCE($3, height), 
           weight = COALESCE($4, weight), 
           fitness_goal = COALESCE($5, fitness_goal),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6
       RETURNING id, email, name, age, height, weight, fitness_goal`,
      [name, age, height, weight, fitness_goal, userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update profile',
      error: error.message 
    });
  }
};

exports.completeOnboarding = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { age, height, weight, fitness_goal } = req.body;
    
    if (!age || !height || !weight || !fitness_goal) {
      return res.status(400).json({ 
        success: false, 
        message: 'All onboarding fields are required' 
      });
    }
    
    const result = await pool.query(
      `UPDATE users 
       SET age = $1, height = $2, weight = $3, fitness_goal = $4, updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING id, email, name, age, height, weight, fitness_goal`,
      [age, height, weight, fitness_goal, userId]
    );
    
    res.json({
      success: true,
      message: 'Onboarding completed',
      user: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to complete onboarding',
      error: error.message 
    });
  }
};

exports.getStats = async (req, res) => {
  try {
    const userId = req.user.sub;
    
    // Get total workouts
    const workoutCount = await pool.query(
      'SELECT COUNT(*) as total FROM workout_logs WHERE user_id = $1',
      [userId]
    );
    
    // Get total calories burned
    const caloriesResult = await pool.query(
      'SELECT COALESCE(SUM(calories_burned), 0) as total FROM workout_logs WHERE user_id = $1',
      [userId]
    );
    
    // Get latest weight
    const latestWeight = await pool.query(
      'SELECT weight, logged_at FROM weight_logs WHERE user_id = $1 ORDER BY logged_at DESC LIMIT 1',
      [userId]
    );
    
    // Get current streak
    const streak = await pool.query(
      'SELECT current_streak, longest_streak, last_workout_date FROM streaks WHERE user_id = $1',
      [userId]
    );
    
    // Get workouts this week
    const weekWorkouts = await pool.query(
      `SELECT COUNT(*) as count FROM workout_logs 
       WHERE user_id = $1 AND completed_at >= NOW() - INTERVAL '7 days'`,
      [userId]
    );
    
    res.json({
      success: true,
      stats: {
        totalWorkouts: parseInt(workoutCount.rows[0].total),
        totalCalories: parseInt(caloriesResult.rows[0].total),
        latestWeight: latestWeight.rows[0] || null,
        currentStreak: streak.rows[0]?.current_streak || 0,
        longestStreak: streak.rows[0]?.longest_streak || 0,
        lastWorkoutDate: streak.rows[0]?.last_workout_date || null,
        workoutsThisWeek: parseInt(weekWorkouts.rows[0].count)
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch stats',
      error: error.message 
    });
  }
};