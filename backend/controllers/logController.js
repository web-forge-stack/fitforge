const pool = require('../config/db');

// Log a completed workout
exports.logWorkout = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { workout_id, duration, calories_burned, notes } = req.body;
    
    if (!workout_id) {
      return res.status(400).json({ 
        success: false, 
        message: 'Workout ID is required' 
      });
    }
    
    // Insert workout log
    const result = await pool.query(
      `INSERT INTO workout_logs (user_id, workout_id, duration, calories_burned, notes, completed_at)
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
       RETURNING *`,
      [userId, workout_id, duration, calories_burned, notes]
    );
    
    // Update streak
    await updateStreak(userId);
    
    res.status(201).json({
      success: true,
      message: 'Workout logged successfully',
      log: result.rows[0]
    });
  } catch (error) {
    console.error('Log workout error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to log workout',
      error: error.message 
    });
  }
};

// Get workout logs
exports.getWorkoutLogs = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { limit = 30 } = req.query;
    
    const result = await pool.query(
      `SELECT wl.*, w.name as workout_name, w.type
       FROM workout_logs wl
       JOIN workouts w ON wl.workout_id = w.id
       WHERE wl.user_id = $1
       ORDER BY wl.completed_at DESC
       LIMIT $2`,
      [userId, limit]
    );
    
    res.json({
      success: true,
      logs: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch workout logs',
      error: error.message 
    });
  }
};

// Log weight
exports.logWeight = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { weight, logged_at } = req.body;
    
    if (!weight) {
      return res.status(400).json({ 
        success: false, 
        message: 'Weight is required' 
      });
    }
    
    const result = await pool.query(
      `INSERT INTO weight_logs (user_id, weight, logged_at)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [userId, weight, logged_at || new Date()]
    );
    
    res.status(201).json({
      success: true,
      message: 'Weight logged successfully',
      log: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to log weight',
      error: error.message 
    });
  }
};

// Get weight logs
exports.getWeightLogs = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { limit = 30 } = req.query;
    
    const result = await pool.query(
      `SELECT * FROM weight_logs 
       WHERE user_id = $1 
       ORDER BY logged_at DESC 
       LIMIT $2`,
      [userId, limit]
    );
    
    res.json({
      success: true,
      logs: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch weight logs',
      error: error.message 
    });
  }
};

// Helper function to update streak
async function updateStreak(userId) {
  try {
    // Get current streak info
    const streakResult = await pool.query(
      'SELECT * FROM streaks WHERE user_id = $1',
      [userId]
    );
    
    if (streakResult.rows.length === 0) {
      // Create streak if doesn't exist
      await pool.query(
        'INSERT INTO streaks (user_id, current_streak, longest_streak, last_workout_date) VALUES ($1, 1, 1, CURRENT_DATE)',
        [userId]
      );
      return;
    }
    
    const streak = streakResult.rows[0];
    const today = new Date().toISOString().split('T')[0];
    const lastWorkout = streak.last_workout_date ? streak.last_workout_date.toISOString().split('T')[0] : null;
    
    let newStreak = streak.current_streak;
    
    if (lastWorkout === today) {
      // Already worked out today, no change
      return;
    } else if (lastWorkout === getYesterday()) {
      // Consecutive day
      newStreak += 1;
    } else {
      // Streak broken
      newStreak = 1;
    }
    
    const longestStreak = Math.max(newStreak, streak.longest_streak);
    
    await pool.query(
      'UPDATE streaks SET current_streak = $1, longest_streak = $2, last_workout_date = CURRENT_DATE WHERE user_id = $3',
      [newStreak, longestStreak, userId]
    );
  } catch (error) {
    console.error('Update streak error:', error);
  }
}

function getYesterday() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date.toISOString().split('T')[0];
}