const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
  createGame,
  joinGame,
  getGame,
  makeMove,
  getAvailableGames,
  validateMakeMove,
  validateCreateGame
} = require('../controllers/gameController');

// Get available games to join
router.get('/available', getAvailableGames);

// Create new game
router.post('/create', authMiddleware, validateCreateGame, createGame);

// Join existing game
router.post('/:gameId/join', authMiddleware, joinGame);

// Get game details and moves
router.get('/:gameId', authMiddleware, getGame);

// Make a move in a game
router.post('/:gameId/move', authMiddleware, validateMakeMove, makeMove);

module.exports = router;
