const db = require('../config/db');

const calculateEloRating = (playerRating, opponentRating, score, kFactor = 32) => {
  const expectedScore = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  const newRating = playerRating + kFactor * (score - expectedScore);
  return Math.round(newRating);
};

const updateRatings = async (gameId, winner) => {
  try {
    // Get game details
    const game = await db.get(`
      SELECT player1_id, player2_id, mode
      FROM games 
      WHERE id = ?
    `, [gameId]);

    if (!game || game.mode !== 'vs_human') {
      return; // Skip AI games
    }

    // Get current ratings
    const player1 = await db.get('SELECT id, rating FROM users WHERE id = ?', [game.player1_id]);
    const player2 = await db.get('SELECT id, rating FROM users WHERE id = ?', [game.player2_id]);

    if (!player1 || !player2) {
      return;
    }

    // Calculate scores
    let player1Score, player2Score;
    
    if (winner === 'white') {
      player1Score = 1;
      player2Score = 0;
    } else if (winner === 'black') {
      player1Score = 0;
      player2Score = 1;
    } else {
      player1Score = 0.5;
      player2Score = 0.5;
    }

    // Calculate new ratings
    const player1NewRating = calculateEloRating(player1.rating, player2.rating, player1Score);
    const player2NewRating = calculateEloRating(player2.rating, player1.rating, player2Score);

    // Update ratings in database
    await db.run('UPDATE users SET rating = ? WHERE id = ?', [player1NewRating, player1.id]);
    await db.run('UPDATE users SET rating = ? WHERE id = ?', [player2NewRating, player2.id]);

    console.log(`Updated ratings: Player1 ${player1.rating} → ${player1NewRating}, Player2 ${player2.rating} → ${player2NewRating}`);
    
    return {
      player1: { old: player1.rating, new: player1NewRating },
      player2: { old: player2.rating, new: player2NewRating }
    };
  } catch (error) {
    console.error('Error updating ratings:', error);
    return null;
  }
};

const getRatingChanges = async (userId, limit = 10) => {
  try {
    // This would require a rating history table for full implementation
    // For now, return recent games with rating snapshots
    const recentGames = await db.all(`
      SELECT 
        g.id, g.winner_id, g.created_at,
        CASE 
          WHEN g.player1_id = ? THEN u2.rating
          ELSE u1.rating
        END as opponent_rating,
        CASE 
          WHEN g.winner_id = ? THEN 'win'
          WHEN g.winner_id IS NULL THEN 'draw'
          ELSE 'loss'
        END as result
      FROM games g
      LEFT JOIN users u1 ON g.player1_id = u1.id
      LEFT JOIN users u2 ON g.player2_id = u2.id
      WHERE (g.player1_id = ? OR g.player2_id = ?)
        AND g.status = 'completed'
      ORDER BY g.created_at DESC
      LIMIT ?
    `, [userId, userId, userId, userId, limit]);

    return recentGames;
  } catch (error) {
    console.error('Error getting rating changes:', error);
    return [];
  }
};

module.exports = {
  updateRatings,
  getRatingChanges,
  calculateEloRating
};
