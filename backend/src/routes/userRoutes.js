const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { getProfile, getLeaderboard, getUserStats } = require('../controllers/userController');

// Get user profile (protected)
router.get('/profile', authMiddleware, getProfile);

// Get user statistics (protected)
router.get('/stats', authMiddleware, getUserStats);

// Get leaderboard (public)
router.get('/leaderboard', getLeaderboard);

module.exports = router;
