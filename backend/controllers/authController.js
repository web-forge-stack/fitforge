const pool = require('../config/db');
const { hashPassword, comparePassword, generateToken, generateRefreshToken } = require('../middleware/auth');
const axios = require('axios');

// User Registration
exports.register = async (req, res) => {
  try {
    const { email, password, name, age, height, weight, fitness_goal } = req.body;
    
    // Validate input
    if (!email || !password || !name) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email, password, and name are required' 
      });
    }
    
    if (password.length < 8) {
      return res.status(400).json({ 
        success: false, 
        message: 'Password must be at least 8 characters long' 
      });
    }
    
    // Check if user already exists
    const userCheck = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );
    
    if (userCheck.rows.length > 0) {
      return res.status(409).json({ 
        success: false, 
        message: 'Email already in use' 
      });
    }
    
    // Hash password
    const passwordHash = await hashPassword(password);
    
    // Insert new user
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, name, age, height, weight, fitness_goal, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
       RETURNING id, email, name, age, height, weight, fitness_goal, created_at`,
      [email, passwordHash, name, age || null, height || null, weight || null, fitness_goal || null]
    );
    
    const user = result.rows[0];
    const accessToken = generateToken(user.id, user.email);
    const refreshToken = generateRefreshToken(user.id);
    
    // Initialize streak for new user
    await pool.query(
      'INSERT INTO streaks (user_id, current_streak, longest_streak) VALUES ($1, 0, 0)',
      [user.id]
    );
    
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        age: user.age,
        height: user.height,
        weight: user.weight,
        fitness_goal: user.fitness_goal
      },
      accessToken,
      refreshToken
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Registration failed',
      error: error.message 
    });
  }
};

// User Login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Validate input
    if (!email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email and password are required' 
      });
    }
    
    // Find user
    const result = await pool.query(
      `SELECT id, email, password_hash, name, age, height, weight, fitness_goal FROM users WHERE email = $1`,
      [email]
    );
    
    if (result.rows.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }
    
    const user = result.rows[0];
    const passwordMatch = await comparePassword(password, user.password_hash);
    
    if (!passwordMatch) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }
    
    const accessToken = generateToken(user.id, user.email);
    const refreshToken = generateRefreshToken(user.id);
    
    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        age: user.age,
        height: user.height,
        weight: user.weight,
        fitness_goal: user.fitness_goal
      },
      accessToken,
      refreshToken
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Login failed',
      error: error.message 
    });
  }
};

// Google OAuth Login (Emergent Auth)
exports.googleAuth = async (req, res) => {
  try {
    const { session_id } = req.body;
    
    if (!session_id) {
      return res.status(400).json({ 
        success: false, 
        message: 'Session ID required' 
      });
    }
    
    // Exchange session_id for user data
    const response = await axios.get(
      'https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data',
      {
        headers: {
          'X-Session-ID': session_id
        }
      }
    );
    
    const { id: google_id, email, name, picture } = response.data;
    
    // Check if user exists
    let userResult = await pool.query(
      'SELECT id, email, name, age, height, weight, fitness_goal FROM users WHERE email = $1',
      [email]
    );
    
    let user;
    if (userResult.rows.length === 0) {
      // Create new user
      const insertResult = await pool.query(
        `INSERT INTO users (email, google_id, name, created_at)
         VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
         RETURNING id, email, name, age, height, weight, fitness_goal`,
        [email, google_id, name]
      );
      user = insertResult.rows[0];
      
      // Initialize streak for new user
      await pool.query(
        'INSERT INTO streaks (user_id, current_streak, longest_streak) VALUES ($1, 0, 0)',
        [user.id]
      );
    } else {
      user = userResult.rows[0];
      // Update google_id if not set
      await pool.query(
        'UPDATE users SET google_id = $1 WHERE id = $2',
        [google_id, user.id]
      );
    }
    
    const accessToken = generateToken(user.id, user.email);
    const refreshToken = generateRefreshToken(user.id);
    
    res.json({
      success: true,
      message: 'Google authentication successful',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        age: user.age,
        height: user.height,
        weight: user.weight,
        fitness_goal: user.fitness_goal
      },
      accessToken,
      refreshToken
    });
  } catch (error) {
    console.error('Google auth error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Google authentication failed',
      error: error.message 
    });
  }
};

// Refresh Token
exports.refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({ 
        success: false, 
        message: 'Refresh token required' 
      });
    }
    
    try {
      const decoded = jwt.verify(
        refreshToken, 
        process.env.REFRESH_TOKEN_SECRET
      );
      
      const newAccessToken = generateToken(decoded.sub, decoded.email);
      
      res.json({
        success: true,
        accessToken: newAccessToken
      });
    } catch (err) {
      res.status(401).json({ 
        success: false, 
        message: 'Invalid refresh token' 
      });
    }
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Token refresh failed',
      error: error.message 
    });
  }
};