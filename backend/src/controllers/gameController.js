const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const chessService = require('../services/chessService');
const ratingService = require('../services/ratingService');

const createGame = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: { message: 'Validation failed', details: errors.array() }
      });
    }

    const { mode = 'vs_human', aiDifficulty = 1200 } = req.body;
    const userId = req.user.id;
    const gameId = uuidv4();

    const initialStatus = mode === 'vs_ai' ? 'active' : 'waiting';

    // Create new game
    const result = await db.run(`
      INSERT INTO games (id, player1_id, mode, status, ai_difficulty)
      VALUES (?, ?, ?, ?, ?)
    `, [gameId, userId, mode, initialStatus, aiDifficulty]);

    // Get the created game
    const game = await db.get(`
      SELECT 
        g.*, 
        p1.username as player1_username,
        p2.username as player2_username
      FROM games g
      LEFT JOIN users p1 ON g.player1_id = p1.id
      LEFT JOIN users p2 ON g.player2_id = p2.id
      WHERE g.id = ?
    `, [gameId]);

    res.status(201).json({
      message: 'Game created successfully',
      game
    });
  } catch (error) {
    console.error('Create game error:', error);
    res.status(500).json({
      error: { message: 'Failed to create game' }
    });
  }
};

const joinGame = async (req, res) => {
  try {
    const { gameId } = req.params;
    const userId = req.user.id;

    // Get game and check if it's joinable
    const game = await db.get(`
      SELECT * FROM games 
      WHERE id = ? AND status = 'waiting' AND player1_id != ? AND player2_id IS NULL
    `, [gameId, userId]);

    if (!game) {
      return res.status(404).json({
        error: { message: 'Game not found or cannot be joined' }
      });
    }

    // Join the game
    await db.run(`
      UPDATE games 
      SET player2_id = ?, status = 'active', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [userId, gameId]);

    // Get updated game with player info
    const updatedGame = await db.get(`
      SELECT 
        g.*, 
        p1.username as player1_username,
        p2.username as player2_username
      FROM games g
      LEFT JOIN users p1 ON g.player1_id = p1.id
      LEFT JOIN users p2 ON g.player2_id = p2.id
      WHERE g.id = ?
    `, [gameId]);

    res.json({
      message: 'Joined game successfully',
      game: updatedGame
    });
  } catch (error) {
    console.error('Join game error:', error);
    res.status(500).json({
      error: { message: 'Failed to join game' }
    });
  }
};

const getGame = async (req, res) => {
  try {
    const { gameId } = req.params;
    const userId = req.user.id;

    // Get game with player info
    const game = await db.get(`
      SELECT 
        g.*, 
        p1.username as player1_username,
        p2.username as player2_username
      FROM games g
      LEFT JOIN users p1 ON g.player1_id = p1.id
      LEFT JOIN users p2 ON g.player2_id = p2.id
      WHERE g.id = ? AND (g.player1_id = ? OR g.player2_id = ?)
    `, [gameId, userId, userId]);

    if (!game) {
      return res.status(404).json({
        error: { message: 'Game not found' }
      });
    }

    // Get moves for this game
    const moves = await db.all(`
      SELECT 
        move_number, player_id, player_color, move, 
        from_square, to_square, piece, board_state, created_at
      FROM moves 
      WHERE game_id = ? 
      ORDER BY move_number ASC
    `, [gameId]);

    res.json({
      game,
      moves
    });
  } catch (error) {
    console.error('Get game error:', error);
    res.status(500).json({
      error: { message: 'Failed to fetch game' }
    });
  }
};

const makeMove = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: { message: 'Validation failed', details: errors.array() }
      });
    }

    const { gameId } = req.params;
    const { move, from, to, piece } = req.body;
    const userId = req.user.id;

    // Get current game state
    const game = await db.get(`
      SELECT * FROM games 
      WHERE id = ? AND status = 'active' 
      AND (player1_id = ? OR player2_id = ?)
    `, [gameId, userId, userId]);

    if (!game) {
      return res.status(404).json({
        error: { message: 'Game not found or not active' }
      });
    }

    // Determine player color
    const playerColor = game.player1_id === userId ? 'white' : 'black';

    // Validate move using chess service
    const moveValidation = chessService.validateMove(game.fen, move, playerColor);
    
    if (!moveValidation.valid) {
      return res.status(400).json({
        error: { message: moveValidation.error || 'Invalid move' }
      });
    }

    // Save move to database
    const moveNumber = (game.total_moves || 0) + 1;
    await db.run(`
      INSERT INTO moves (
        game_id, move_number, player_id, player_color, 
        move, from_square, to_square, piece, board_state
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      gameId, moveNumber, userId, playerColor,
      move, from, to, piece, moveValidation.newFen
    ]);

    // Update game state
    await db.run(`
      UPDATE games 
      SET fen = ?, total_moves = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [moveValidation.newFen, moveNumber, gameId]);

    // Check for game over
    const gameStatus = chessService.getGameStatus(moveValidation.newFen);
    
    if (gameStatus.gameOver) {
      // Update game status
      await db.run(`
        UPDATE games 
        SET status = 'completed', winner_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [gameStatus.winner === 'white' ? game.player1_id : 
              gameStatus.winner === 'black' ? game.player2_id : null, gameId]);

      // Update ratings
      if (gameStatus.winner && gameStatus.winner !== 'draw') {
        await ratingService.updateRatings(gameId, gameStatus.winner);
      }

      // Update user stats
      updatePlayerStats(game.player1_id);
      updatePlayerStats(game.player2_id);
    }

    // Get updated game with moves
    const updatedGame = await db.get(`
      SELECT 
        g.*, 
        p1.username as player1_username,
        p2.username as player2_username
      FROM games g
      LEFT JOIN users p1 ON g.player1_id = p1.id
      LEFT JOIN users p2 ON g.player2_id = p2.id
      WHERE g.id = ?
    `, [gameId]);

    const moves = await db.all(`
      SELECT 
        move_number, player_id, player_color, move, 
        from_square, to_square, piece, board_state, created_at
      FROM moves 
      WHERE game_id = ? 
      ORDER BY move_number ASC
    `, [gameId]);

    // Emit real-time update
    const io = req.app.get('io');
    io.to(gameId).emit('move_made', {
      gameId,
      move: {
        move_number: moveNumber,
        player_id: userId,
        player_color: playerColor,
        move,
        from_square: from,
        to_square: to,
        piece,
        board_state: moveValidation.newFen
      },
      gameStatus
    });

    res.json({
      message: 'Move successful',
      game: updatedGame,
      moves,
      gameStatus
    });
  } catch (error) {
    console.error('Make move error:', error);
    res.status(500).json({
      error: { message: 'Failed to make move' }
    });
  }
};

const getAvailableGames = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;

    const games = await db.all(`
      SELECT 
        g.id, g.mode, g.status, g.created_at,
        p1.username as player1_username
      FROM games g
      LEFT JOIN users p1 ON g.player1_id = p1.id
      WHERE g.status = 'waiting' AND g.mode = 'vs_human'
      ORDER BY g.created_at DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);

    res.json({
      games
    });
  } catch (error) {
    console.error('Get available games error:', error);
    res.status(500).json({
      error: { message: 'Failed to fetch available games' }
    });
  }
};

const updatePlayerStats = async (userId) => {
  if (!userId) return;

  const stats = await db.get(`
    SELECT 
      COUNT(*) as total_games,
      COUNT(CASE WHEN winner_id = ? THEN 1 END) as wins,
      COUNT(CASE WHEN winner_id IS NOT NULL AND winner_id != ? THEN 1 END) as losses,
      COUNT(CASE WHEN winner_id IS NULL THEN 1 END) as draws
    FROM games
    WHERE (player1_id = ? OR player2_id = ?)
      AND status = 'completed'
  `, [userId, userId, userId, userId]);

  await db.run(`
    UPDATE users 
    SET games_played = ?, wins = ?, losses = ?, draws = ?
    WHERE id = ?
  `, [
    stats.total_games || 0,
    stats.wins || 0,
    stats.losses || 0,
    stats.draws || 0,
    userId
  ]);
};

const validateMakeMove = [
  body('move')
    .notEmpty()
    .withMessage('Move is required')
    .matches(/^[a-zA-Z0-9+#=/-]+$/)
    .withMessage('Invalid move format (use SAN or coordinate notation)'),
  
  body('from')
    .notEmpty()
    .withMessage('From square is required'),
  
  body('to')
    .notEmpty()
    .withMessage('To square is required'),
  
  body('piece')
    .notEmpty()
    .withMessage('Piece is required')
];

const validateCreateGame = [
  body('mode')
    .optional()
    .isIn(['vs_human', 'vs_ai'])
    .withMessage('Mode must be vs_human or vs_ai'),
  
  body('aiDifficulty')
    .optional()
    .isInt({ min: 500, max: 3000 })
    .withMessage('AI rating must be between 500 and 3000')
];

module.exports = {
  createGame,
  joinGame,
  getGame,
  makeMove,
  getAvailableGames,
  validateMakeMove,
  validateCreateGame
};
