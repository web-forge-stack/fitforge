require('dotenv').config();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Generate JWT Token
function generateToken(userId, email) {
  const payload = {
    sub: userId,
    email: email,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours
  };
  
  return jwt.sign(payload, process.env.JWT_SECRET, {
    algorithm: 'HS256'
  });
}

// Generate Refresh Token
function generateRefreshToken(userId) {
  const payload = {
    sub: userId,
    type: 'refresh',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) // 7 days
  };
  
  return jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET, {
    algorithm: 'HS256'
  });
}

// Hash Password
async function hashPassword(password) {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
}

// Compare Password
async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

// Verify JWT Token
function verifyToken(token) {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256']
    });
    return { valid: true, decoded };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

// Middleware to authenticate routes
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Extract token from "Bearer token"
  
  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Access token required' 
    });
  }
  
  const verification = verifyToken(token);
  if (!verification.valid) {
    return res.status(403).json({ 
      success: false, 
      message: 'Invalid or expired token',
      error: verification.error
    });
  }
  
  req.user = verification.decoded;
  next();
}

module.exports = {
  generateToken,
  generateRefreshToken,
  hashPassword,
  comparePassword,
  verifyToken,
  authenticateToken
};