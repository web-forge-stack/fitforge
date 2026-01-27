const pool = require('../config/db');

// Get all exercises
exports.getAllExercises = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM exercises ORDER BY name'
    );
    
    res.json({
      success: true,
      exercises: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch exercises',
      error: error.message 
    });
  }
};

// Get exercises by muscle group
exports.getExercisesByMuscle = async (req, res) => {
  try {
    const { muscle } = req.params;
    
    const result = await pool.query(
      'SELECT * FROM exercises WHERE muscle_group = $1 ORDER BY name',
      [muscle]
    );
    
    res.json({
      success: true,
      exercises: result.rows
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch exercises',
      error: error.message 
    });
  }
};