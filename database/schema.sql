-- ══════════════════════════════════════════════════════════
-- KIU Campus Chess — Database Schema
-- Compatible with SQLite (dev) and PostgreSQL (production)
-- ══════════════════════════════════════════════════════════

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT    UNIQUE NOT NULL,
    email         TEXT    UNIQUE NOT NULL,
    password_hash TEXT    NOT NULL,
    rating        INTEGER DEFAULT 1200,
    games_played  INTEGER DEFAULT 0,
    wins          INTEGER DEFAULT 0,
    losses        INTEGER DEFAULT 0,
    draws         INTEGER DEFAULT 0,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Games table
CREATE TABLE IF NOT EXISTS games (
    id          TEXT PRIMARY KEY,
    player1_id  INTEGER REFERENCES users(id),
    player2_id  INTEGER REFERENCES users(id),
    mode        TEXT    DEFAULT 'vs_human',  -- 'vs_human' or 'vs_ai'
    status      TEXT    DEFAULT 'waiting',   -- 'waiting','active','white_wins','black_wins','draw','abandoned'
    winner_id   INTEGER REFERENCES users(id),
    fen         TEXT    DEFAULT 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    ai_difficulty INTEGER DEFAULT 2,
    total_moves INTEGER DEFAULT 0,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Moves table
CREATE TABLE IF NOT EXISTS moves (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id     TEXT    NOT NULL REFERENCES games(id),
    move_number INTEGER NOT NULL,
    player_id   INTEGER REFERENCES users(id),
    player_color TEXT   DEFAULT 'white',
    move        TEXT    NOT NULL,           -- SAN notation (e.g. 'e4', 'Nf3')
    from_square TEXT,
    to_square   TEXT,
    piece       TEXT,
    board_state TEXT    NOT NULL,           -- FEN after move
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_moves_game ON moves(game_id);
CREATE INDEX IF NOT EXISTS idx_games_player1 ON games(player1_id);
CREATE INDEX IF NOT EXISTS idx_games_player2 ON games(player2_id);
CREATE INDEX IF NOT EXISTS idx_users_rating ON users(rating DESC);
