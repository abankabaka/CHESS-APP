# Campus Chess - Modern Web Application

A full-featured chess application built with Node.js/Express backend and vanilla JavaScript frontend, featuring real-time multiplayer gameplay, AI opponents, and a comprehensive rating system.

## 🏗️ Architecture

This application follows a clean 3-tier architecture:

```
CHESS APP/
├── backend/           ← Node.js + Express API
│   ├── src/
│   │   ├── config/        ← Database configuration
│   │   ├── controllers/   ← Request handlers
│   │   ├── routes/        ← API routes
│   │   ├── services/      ← Business logic
│   │   ├── middleware/    ← Authentication
│   │   ├── models/        ← Data models
│   │   ├── utils/         ← Utilities
│   │   ├── app.js         ← Express app
│   │   └── server.js      ← Server + WebSocket
│   ├── package.json
│   └── .env
├── frontend/          ← Web UI (HTML/CSS/JS)
│   ├── index.html     ← Lobby / Home
│   ├── login.html     ← Login page
│   ├── register.html  ← Register page
│   ├── game.html      ← Chess board
│   ├── profile.html   ← User profile
│   ├── leaderboard.html ← Leaderboard
│   ├── history.html   ← Game history
│   ├── css/
│   │   └── styles.css ← Unified styling
│   └── js/
│       ├── api.js         ← API service
│       ├── auth.js        ← Authentication
│       ├── game.js        ← Game logic
│       ├── chess-engine.js ← AI engine
│       ├── lobby.js       ← Lobby functionality
│       ├── leaderboard.js ← Leaderboard
│       ├── profile.js     ← Profile management
│       └── history.js     ← Game history
└── docs/
    └── README.md      ← This file
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Modern web browser

### Installation

1. **Clone and setup backend:**
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment:**
   ```bash
   # Copy and edit .env file
   cp .env.example .env
   # Edit .env with your settings
   ```

3. **Start the backend server:**
   ```bash
   npm run dev
   ```
   The backend will start on `http://localhost:3000`

4. **Serve the frontend:**
   ```bash
   # You can use any static file server
   cd frontend
   # Using Python:
   python -m http.server 5500
   # Using Node.js serve:
   npx serve . -p 5500
   ```
   The frontend will be available at `http://localhost:5500`

## 🎮 Features

### Core Gameplay
- **Real-time Multiplayer**: Play against other users with WebSocket-based real-time updates
- **AI Opponents**: 5 difficulty levels using minimax algorithm with alpha-beta pruning
- **Move Validation**: Server-side chess move validation using chess.js
- **Game History**: Complete move history with PGN export

### User System
- **Authentication**: Secure JWT-based login/registration
- **User Profiles**: Track games, ratings, and statistics
- **Rating System**: Elo rating calculations for competitive play
- **Leaderboard**: Global rankings with win rates and statistics

### User Interface
- **Modern Dark Theme**: Clean, responsive design
- **Interactive Chess Board**: Click-based move selection with visual feedback
- **Real-time Updates**: Instant move notifications and game status updates
- **Mobile Responsive**: Works on all device sizes

## 📡 API Documentation

### Authentication Endpoints

#### POST /api/auth/register
```json
{
  "username": "player123",
  "email": "player@example.com",
  "password": "Password123"
}
```

#### POST /api/auth/login
```json
{
  "email": "player@example.com",
  "password": "Password123"
}
```

### Game Endpoints

#### POST /api/games/create
```json
{
  "mode": "vs_human",
  "aiDifficulty": 2
}
```

#### POST /api/games/:gameId/join
Join an existing waiting game

#### GET /api/games/:gameId
Get game state and move history

#### POST /api/games/:gameId/move
```json
{
  "move": "e2e4",
  "from": "e2",
  "to": "e4",
  "piece": "p"
}
```

#### GET /api/games/available
Get list of joinable games

### User Endpoints

#### GET /api/users/profile
Get user profile and recent games

#### GET /api/users/stats
Get user statistics

#### GET /api/users/leaderboard
Get global leaderboard

## 🎯 Game Modes

### vs Human
- Create a game and wait for an opponent
- Join existing waiting games
- Real-time move synchronization
- Elo rating updates

### vs AI
- 5 difficulty levels (Easy to Master)
- AI uses minimax with position evaluation
- No rating impact (optional)
- Instant gameplay

## 🏆 Rating System

- **Elo Rating**: Standard Elo calculation with K-factor of 32
- **Initial Rating**: 1200 for all new players
- **Rating Changes**: 
  - Win: +16 to +32 points (based on opponent rating)
  - Loss: -16 to -32 points
  - Draw: ±0 to ±4 points

## 🛠️ Development

### Backend Technologies
- **Node.js**: Runtime environment
- **Express.js**: Web framework
- **Socket.io**: Real-time communication
- **SQLite**: Database (better-sqlite3)
- **JWT**: Authentication
- **bcryptjs**: Password hashing
- **chess.js**: Chess logic and validation

### Frontend Technologies
- **Vanilla JavaScript**: No framework dependencies
- **CSS3**: Modern styling with CSS variables
- **WebSocket API**: Real-time communication
- **Fetch API**: HTTP requests

### Database Schema

#### Users Table
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  rating INTEGER DEFAULT 1200,
  games_played INTEGER DEFAULT 0,
  wins INTEGER DEFAULT 0,
  losses INTEGER DEFAULT 0,
  draws INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Games Table
```sql
CREATE TABLE games (
  id TEXT PRIMARY KEY,
  player1_id INTEGER REFERENCES users(id),
  player2_id INTEGER REFERENCES users(id),
  mode TEXT DEFAULT 'vs_human',
  status TEXT DEFAULT 'waiting',
  winner_id INTEGER REFERENCES users(id),
  fen TEXT DEFAULT 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  ai_difficulty INTEGER DEFAULT 2,
  total_moves INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Moves Table
```sql
CREATE TABLE moves (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_id TEXT NOT NULL REFERENCES games(id),
  move_number INTEGER NOT NULL,
  player_id INTEGER REFERENCES users(id),
  player_color TEXT DEFAULT 'white',
  move TEXT NOT NULL,
  from_square TEXT,
  to_square TEXT,
  piece TEXT,
  board_state TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 🔧 Configuration

### Environment Variables
```env
PORT=3000
JWT_SECRET=your-super-secret-jwt-key
DB_PATH=./data/chess.db
FRONTEND_URL=http://localhost:5500
```

## 🧪 Testing

### Manual Testing Steps

1. **User Registration**:
   - Visit `http://localhost:5500/register.html`
   - Create a new account with valid credentials

2. **Login**:
   - Visit `http://localhost:5500/login.html`
   - Login with created credentials

3. **Create Game**:
   - From lobby, click "Create New Game"
   - Choose game mode and settings

4. **Join Game**:
   - From lobby, select an available game
   - Click "Join Game"

5. **Play Game**:
   - Make moves by clicking pieces and destination squares
   - Verify real-time updates in multiplayer games

6. **AI Game**:
   - Create "vs AI" game
   - Test different difficulty levels

7. **Leaderboard**:
   - Visit leaderboard page
   - Verify rankings and statistics

## 🚀 Deployment

### Production Considerations

1. **Environment**: Set `NODE_ENV=production`
2. **Database**: Consider PostgreSQL for production
3. **HTTPS**: Use SSL certificates
4. **CORS**: Configure proper CORS settings
5. **Rate Limiting**: Implement API rate limiting
6. **Logging**: Add comprehensive logging

### Docker Deployment (Optional)

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Errors**:
   - Check `.env` file configuration
   - Ensure database directory exists
   - Verify file permissions

2. **CORS Errors**:
   - Check `FRONTEND_URL` in `.env`
   - Verify frontend URL matches configuration

3. **WebSocket Connection Issues**:
   - Check firewall settings
   - Verify port accessibility
   - Check browser console for errors

4. **Move Validation Errors**:
   - Check chess.js version compatibility
   - Verify FEN string format
   - Check move notation format

### Debug Mode

Enable debug logging by setting:
```env
NODE_ENV=development
DEBUG=*
```

## 📞 Support

For issues and questions:
- Check the troubleshooting section
- Review browser console for errors
- Verify backend logs for detailed error information
