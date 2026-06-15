const { Chess } = require('chess.js');

const validateMove = (currentFen, move, playerColor) => {
  try {
    const chess = new Chess(currentFen);
    
    // Check if it's the player's turn
    const currentTurn = chess.turn();
    if (currentTurn !== playerColor[0]) {
      return { valid: false, error: 'Not your turn' };
    }

    // Attempt to make the move
    const moveResult = chess.move(move, { sloppy: true });
    
    if (!moveResult) {
      return { valid: false, error: 'Invalid move' };
    }

    return {
      valid: true,
      newFen: chess.fen(),
      move: moveResult
    };
  } catch (error) {
    return { valid: false, error: 'Invalid move format' };
  }
};

const getGameStatus = (fen) => {
  try {
    const chess = new Chess(fen);
    
    if (chess.isCheckmate()) {
      return {
        gameOver: true,
        result: chess.turn() === 'w' ? 'black-wins' : 'white-wins',
        winner: chess.turn() === 'w' ? 'black' : 'white',
        reason: 'checkmate'
      };
    }

    if (chess.isStalemate()) {
      return {
        gameOver: true,
        result: 'draw',
        winner: null,
        reason: 'stalemate'
      };
    }

    if (chess.isThreefoldRepetition()) {
      return {
        gameOver: true,
        result: 'draw',
        winner: null,
        reason: 'threefold-repetition'
      };
    }

    if (chess.isInsufficientMaterial()) {
      return {
        gameOver: true,
        result: 'draw',
        winner: null,
        reason: 'insufficient-material'
      };
    }

    if (chess.isDraw()) {
      return {
        gameOver: true,
        result: 'draw',
        winner: null,
        reason: 'fifty-move-rule'
      };
    }

    // Game is still ongoing
    return {
      gameOver: false,
      inCheck: chess.inCheck(),
      turn: chess.turn(),
      moveNumber: Math.floor(chess.moveNumber() / 2) + 1
    };
  } catch (error) {
    return {
      gameOver: false,
      error: 'Invalid FEN position'
    };
  }
};

const getPossibleMoves = (fen) => {
  try {
    const chess = new Chess(fen);
    return chess.moves({ verbose: true });
  } catch (error) {
    return [];
  }
};

const isValidFen = (fen) => {
  try {
    const chess = new Chess(fen);
    return true;
  } catch (error) {
    return false;
  }
};

module.exports = {
  validateMove,
  getGameStatus,
  getPossibleMoves,
  isValidFen
};
