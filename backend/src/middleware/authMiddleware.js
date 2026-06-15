const jwt = require('jsonwebtoken');
const db = require('../config/db');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: { message: 'Access token required' } });
    }
 
    const token = authHeader.substring(7);
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Get user from database to ensure they still exist
      const user = await db.get('SELECT id, username, email, rating FROM users WHERE id = ?', [decoded.userId]);
      
      if (!user) {
        return res.status(401).json({ error: { message: 'User not found' } });
      }
 
      req.user = user;
      next();
    } catch (jwtError) {
      console.error('JWT Error:', jwtError);
      return res.status(401).json({ error: { message: 'Invalid token' } });
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({ error: { message: 'Authentication error' } });
  }
};

module.exports = authMiddleware;
