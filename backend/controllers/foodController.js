const pool = require('../config/db');

// Log food entry
exports.logFood = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { food_name, calories, protein, carbs, fat, serving_size, meal_type } = req.body;
    
    if (!food_name || !calories) {
      return res.status(400).json({ 
        success: false, 
        message: 'Food name and calories are required' 
      });
    }
    
    const result = await pool.query(
      `INSERT INTO food_logs (user_id, food_name, calories, protein, carbs, fat, serving_size, meal_type, logged_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)
       RETURNING *`,
      [userId, food_name, calories, protein, carbs, fat, serving_size, meal_type || 'snack']
    );
    
    res.status(201).json({
      success: true,
      message: 'Food logged successfully',
      log: result.rows[0]
    });
  } catch (error) {
    console.error('Log food error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to log food',
      error: error.message 
    });
  }
};

// Get food logs for a date range
exports.getFoodLogs = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { date } = req.query;
    
    let query;
    let params;
    
    if (date) {
      // Get logs for specific date
      query = `SELECT * FROM food_logs 
               WHERE user_id = $1 AND DATE(logged_at) = $2
               ORDER BY logged_at DESC`;
      params = [userId, date];
    } else {
      // Get logs for last 30 days
      query = `SELECT * FROM food_logs 
               WHERE user_id = $1 AND logged_at >= NOW() - INTERVAL '30 days'
               ORDER BY logged_at DESC`;
      params = [userId];
    }
    
    const result = await pool.query(query, params);
    
    res.json({
      success: true,
      logs: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch food logs',
      error: error.message 
    });
  }
};

// Get today's calorie summary
exports.getTodaySummary = async (req, res) => {
  try {
    const userId = req.user.sub;
    const today = new Date().toISOString().split('T')[0];
    
    // Get food calories consumed today
    const foodResult = await pool.query(
      `SELECT COALESCE(SUM(calories), 0) as total_consumed,
              COALESCE(SUM(protein), 0) as total_protein,
              COALESCE(SUM(carbs), 0) as total_carbs,
              COALESCE(SUM(fat), 0) as total_fat,
              COUNT(*) as meal_count
       FROM food_logs 
       WHERE user_id = $1 AND DATE(logged_at) = $2`,
      [userId, today]
    );
    
    // Get calories burned today from workouts
    const workoutResult = await pool.query(
      `SELECT COALESCE(SUM(calories_burned), 0) as total_burned
       FROM workout_logs 
       WHERE user_id = $1 AND DATE(completed_at) = $2`,
      [userId, today]
    );
    
    // Get user's calorie goal
    const userResult = await pool.query(
      'SELECT daily_calorie_goal FROM users WHERE id = $1',
      [userId]
    );
    
    const consumed = parseInt(foodResult.rows[0].total_consumed);
    const burned = parseInt(workoutResult.rows[0].total_burned);
    const goal = userResult.rows[0]?.daily_calorie_goal || 2000;
    const net = consumed - burned;
    const remaining = goal - net;
    
    res.json({
      success: true,
      summary: {
        consumed,
        burned,
        net,
        goal,
        remaining,
        protein: parseFloat(foodResult.rows[0].total_protein) || 0,
        carbs: parseFloat(foodResult.rows[0].total_carbs) || 0,
        fat: parseFloat(foodResult.rows[0].total_fat) || 0,
        meal_count: parseInt(foodResult.rows[0].meal_count)
      }
    });
  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch calorie summary',
      error: error.message 
    });
  }
};

// Delete food log
exports.deleteFood = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { id } = req.params;
    
    const result = await pool.query(
      'DELETE FROM food_logs WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Food log not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Food log deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete food log',
      error: error.message 
    });
  }
};

// Update daily calorie goal
exports.updateCalorieGoal = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { goal } = req.body;
    
    if (!goal || goal < 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid calorie goal is required'
      });
    }
    
    await pool.query(
      'UPDATE users SET daily_calorie_goal = $1 WHERE id = $2',
      [goal, userId]
    );
    
    res.json({
      success: true,
      message: 'Calorie goal updated successfully',
      goal
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update calorie goal',
      error: error.message 
    });
  }
};
