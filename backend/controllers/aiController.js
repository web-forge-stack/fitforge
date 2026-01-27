const { spawn } = require('child_process');
const path = require('path');
const pool = require('../config/db');

// Generate AI workout using Python script
exports.generateWorkout = async (req, res) => {
  try {
    const userId = req.user.sub;
    const { name, fitness_goal, equipment, duration, fitness_level } = req.body;
    
    if (!name || !fitness_goal || !duration || !fitness_level) {
      return res.status(400).json({ 
        success: false, 
        message: 'Name, fitness goal, duration, and fitness level are required' 
      });
    }
    
    // Call Python script for AI generation
    const pythonScript = path.join(__dirname, '../scripts/ai_workout_generator.py');
    const python = spawn('/root/.venv/bin/python3', [
      pythonScript,
      JSON.stringify({ fitness_goal, equipment: equipment || 'none', duration, fitness_level })
    ]);
    
    let output = '';
    let errorOutput = '';
    
    python.stdout.on('data', (data) => {
      output += data.toString();
    });
    
    python.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });
    
    python.on('close', async (code) => {
      if (code !== 0) {
        console.error('Python error:', errorOutput);
        return res.status(500).json({ 
          success: false, 
          message: 'Failed to generate AI workout',
          error: errorOutput
        });
      }
      
      try {
        const workoutData = JSON.parse(output);
        
        // Save workout to database
        const workoutResult = await pool.query(
          `INSERT INTO workouts (name, type, difficulty, duration, description, created_by, is_custom, is_ai_generated)
           VALUES ($1, $2, $3, $4, $5, $6, true, true)
           RETURNING *`,
          [name, workoutData.type, workoutData.difficulty, workoutData.duration, workoutData.description, userId]
        );
        
        const workout = workoutResult.rows[0];
        
        // Insert exercises
        for (let i = 0; i < workoutData.exercises.length; i++) {
          const ex = workoutData.exercises[i];
          
          // First, check if exercise exists
          let exerciseResult = await pool.query(
            'SELECT id FROM exercises WHERE name = $1',
            [ex.name]
          );
          
          let exerciseId;
          if (exerciseResult.rows.length === 0) {
            // Create new exercise
            const newExercise = await pool.query(
              `INSERT INTO exercises (name, muscle_group, equipment, difficulty, instructions)
               VALUES ($1, $2, $3, $4, $5)
               RETURNING id`,
              [ex.name, ex.muscle_group, ex.equipment, ex.difficulty, ex.instructions]
            );
            exerciseId = newExercise.rows[0].id;
          } else {
            exerciseId = exerciseResult.rows[0].id;
          }
          
          // Link exercise to workout
          await pool.query(
            `INSERT INTO workout_exercises (workout_id, exercise_id, sets, reps, rest_seconds, order_index)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [workout.id, exerciseId, ex.sets, ex.reps, ex.rest_seconds, i]
          );
        }
        
        res.json({
          success: true,
          message: 'Workout generated and saved successfully',
          workout: {
            id: workout.id,
            name: workout.name,
            ...workoutData
          }
        });
      } catch (parseError) {
        console.error('Parse error:', parseError);
        res.status(500).json({ 
          success: false, 
          message: 'Failed to parse AI response',
          error: parseError.message
        });
      }
    });
    
  } catch (error) {
    console.error('AI workout generation error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to generate AI workout',
      error: error.message 
    });
  }
};