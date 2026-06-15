const http = require('http');
const socketIo = require('socket.io');
const app = require('./app');
const db = require('./config/db');

const PORT = process.env.PORT || 3000;

const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: '*', // More permissive for development
    methods: ['GET', 'POST']
  }
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join game room
  socket.on('join_game', (gameId) => {
    socket.join(gameId);
    console.log(`User ${socket.id} joined game ${gameId}`);
  });

  // Handle chess moves
  socket.on('make_move', (data) => {
    const { gameId, move, playerColor } = data;
    
    // Broadcast to other players in the game
    socket.to(gameId).emit('move_made', {
      move,
      playerColor,
      timestamp: new Date().toISOString()
    });
  });

  // Handle game status updates
  socket.on('game_update', (data) => {
    const { gameId, status, winner } = data;
    
    socket.to(gameId).emit('game_updated', {
      status,
      winner,
      timestamp: new Date().toISOString()
    });
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Make io available to other modules
app.set('io', io);

server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
});
