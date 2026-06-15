const db = require('../config/db');

const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user stats
    const user = await db.get(`
      SELECT 
        id, username, email, rating, 
        games_played, wins, losses, draws,
        created_at
      FROM users 
      WHERE id = ?
    `, [userId]);

    if (!user) {
      return res.status(404).json({
        error: { message: 'User not found' }
      });
    }

    // Get recent games
    const recentGames = await db.all(`
      SELECT 
        g.id, g.mode, g.status, g.winner_id, g.total_moves, g.created_at,
        p1.username as player1_username,
        p2.username as player2_username
      FROM games g
      LEFT JOIN users p1 ON g.player1_id = p1.id
      LEFT JOIN users p2 ON g.player2_id = p2.id
      WHERE g.player1_id = ? OR g.player2_id = ?
      ORDER BY g.created_at DESC
      LIMIT 10
    `, [userId, userId]);

    res.json({
      user,
      recentGames
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      error: { message: 'Failed to fetch profile' }
    });
  }
};

const getLeaderboard = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;

    const topPlayers = await db.all(`
      SELECT 
        id, username, rating, 
        games_played, wins, losses, draws,
        ROUND((wins * 100.0 / NULLIF(games_played, 0)), 2) as win_rate
      FROM users
      WHERE games_played > 0
      ORDER BY rating DESC, win_rate DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);

    // Get total count for pagination
    const totalCount = await db.get(`
      SELECT COUNT(*) as count FROM users WHERE games_played > 0
    `);

    res.json({
      players: topPlayers,
      pagination: {
        total: totalCount.count,
        limit,
        offset,
        hasMore: offset + limit < totalCount.count
      }
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({
      error: { message: 'Failed to fetch leaderboard' }
    });
  }
};

const getUserStats = async (req, res) => {
  try {
    const userId = req.user.id;

    const stats = await db.get(`
      SELECT 
        COUNT(*) as total_games,
        COUNT(CASE WHEN winner_id = ? THEN 1 END) as wins,
        COUNT(CASE WHEN winner_id IS NOT NULL AND winner_id != ? THEN 1 END) as losses,
        COUNT(CASE WHEN winner_id IS NULL AND status = 'completed' THEN 1 END) as draws,
        AVG(CASE WHEN winner_id = ? THEN total_moves END) as avg_moves_per_win
      FROM games
      WHERE (player1_id = ? OR player2_id = ?)
        AND status = 'completed'
    `, [userId, userId, userId, userId, userId]);

    res.json({
      total_games: stats.total_games || 0,
      wins: stats.wins || 0,
      losses: stats.losses || 0,
      draws: stats.draws || 0,
      win_rate: stats.total_games > 0 ? Math.round((stats.wins / stats.total_games) * 100) : 0,
      avg_moves_per_win: Math.round(stats.avg_moves_per_win || 0)
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      error: { message: 'Failed to fetch user stats' }
    });
  }
};

module.exports = {
  getProfile,
  getLeaderboard,
  getUserStats
};
