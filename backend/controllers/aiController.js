const { spawn } = require('child_process');
const path = require('path');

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
    
    python.on('close', (code) => {
      if (code !== 0) {
        console.error('Python error:', errorOutput);
        return res.status(500).json({ 
          success: false, 
          message: 'Failed to generate AI workout',
          error: errorOutput
        });
      }
      
      try {
        const workout = JSON.parse(output);
        res.json({
          success: true,
          workout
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