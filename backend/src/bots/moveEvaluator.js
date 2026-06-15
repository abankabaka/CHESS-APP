/**
 * Move Evaluator
 * Converts Stockfish analysis into meaningful evaluations
 * Provides candidate move generation and filtering
 */

const Chess = require('chess.js').Chess;

class MoveEvaluator {
  /**
   * Extract candidate moves from Stockfish analysis
   * @param {Object} analysis - Stockfish analysis result
   * @param {number} topN - Number of top moves to return
   * @returns {Array} Array of candidate moves with scores
   */
  static getCandidateMoves(analysis, topN = 5) {
    if (!analysis || !analysis.moves || analysis.moves.length === 0) {
      return [];
    }

    const candidates = analysis.moves
      .slice(0, topN)
      .map(move => ({
        move: this.extractFirstMove(move.pv),
        pv: move.pv,
        score: move.score,
        depth: move.depth,
        nodes: move.nodes,
        evaluation: this.scoreToEvaluation(move.score),
        isForcingMove: this.isForcingMove(move.pv)
      }))
      .filter(m => m.move !== null);

    return candidates;
  }

  /**
   * Extract first move from PV (principal variation)
   */
  static extractFirstMove(pv) {
    if (!pv) return null;
    const moves = pv.split(' ');
    return moves[0] || null;
  }

  /**
   * Convert Stockfish score to evaluation
   */
  static scoreToEvaluation(score) {
    if (!score) return { type: 'unknown', value: 0 };

    if (score.type === 'cp') {
      // Centipawn score
      return {
        type: 'centipawn',
        value: score.value,
        pieceValue: score.value / 100 // Convert to piece value
      };
    } else if (score.type === 'mate') {
      // Mate in N moves
      return {
        type: 'mate',
        value: score.value,
        isMate: true,
        movesToMate: Math.abs(score.value)
      };
    }

    return { type: 'unknown', value: 0 };
  }

  /**
   * Detect if a move is forcing (check, capture, threat)
   */
  static isForcingMove(pv, fen) {
    const game = new Chess(fen);
    const firstMove = this.extractFirstMove(pv);
    
    if (!firstMove) return false;

    const move = game.move(firstMove, { sloppy: true });
    if (!move) return false;

    return move.flags.includes('c') || // Capture
           move.flags.includes('+') || // Check
           move.flags.includes('#');   // Checkmate
  }

  /**
   * Score moves by strength of evaluation
   */
  static scoreMoves(candidates) {
    if (candidates.length === 0) return [];

    const scores = [];
    let maxScore = -Infinity;

    // Calculate raw scores based on evaluation
    candidates.forEach((candidate, idx) => {
      let score = 0;

      if (candidate.evaluation.type === 'mate') {
        // Strongly prefer mating moves
        score = candidate.evaluation.value > 0 ? 1000 : -1000;
      } else if (candidate.evaluation.type === 'centipawn') {
        score = candidate.evaluation.value;
      } else {
        score = 0;
      }

      // Prefer best move slightly more
      if (idx === 0) {
        score *= 1.1;
      }

      scores.push({
        move: candidate.move,
        evaluation: candidate.evaluation,
        engineScore: score,
        rank: idx + 1
      });

      maxScore = Math.max(maxScore, score);
    });

    // Normalize scores
    return scores.map(s => ({
      ...s,
      normalizedScore: maxScore > 0 ? s.engineScore / maxScore : 0
    }));
  }

  /**
   * Detect tactical themes in position
   */
  static analyzeTactics(analysis, fen) {
    const game = new Chess(fen);
    const candidates = this.getCandidateMoves(analysis, 5);
    
    const tactics = {
      hasMateInOne: false,
      hasCheck: false,
      hasCapture: false,
      hasPinning: false,
      hasFork: false,
      hasSkewer: false,
      hasCombination: false
    };

    candidates.forEach(candidate => {
      const testGame = new Chess(fen);
      const move = testGame.move(candidate.move, { sloppy: true });
      
      if (!move) return;

      if (move.flags.includes('#')) {
        tactics.hasMateInOne = true;
      }
      if (move.flags.includes('+')) {
        tactics.hasCheck = true;
      }
      if (move.flags.includes('c')) {
        tactics.hasCapture = true;
      }
    });

    // Check for multi-move combinations in PV
    if (analysis.moves.length > 0 && analysis.moves[0].pv) {
      const pv = analysis.moves[0].pv.split(' ');
      if (pv.length >= 2) {
        tactics.hasCombination = true;
      }
    }

    return tactics;
  }

  /**
   * Evaluate endgame difficulty
   */
  static evaluateEndgameDifficulty(fen) {
    const game = new Chess(fen);
    const board = game.board();
    
    let whiteKnights = 0, whiteBishops = 0, whiteRooks = 0, whiteQueens = 0;
    let blackKnights = 0, blackBishops = 0, blackRooks = 0, blackQueens = 0;

    board.forEach(row => {
      row.forEach(square => {
        if (!square) return;

        const piece = square.type.toLowerCase();
        const color = square.color;

        if (color === 'w') {
          if (piece === 'n') whiteKnights++;
          else if (piece === 'b') whiteBishops++;
          else if (piece === 'r') whiteRooks++;
          else if (piece === 'q') whiteQueens++;
        } else {
          if (piece === 'n') blackKnights++;
          else if (piece === 'b') blackBishops++;
          else if (piece === 'r') blackRooks++;
          else if (piece === 'q') blackQueens++;
        }
      });
    });

    const totalMaterial = whiteKnights + whiteBishops + whiteRooks + whiteQueens +
                         blackKnights + blackBishops + blackRooks + blackQueens;

    return {
      isEndgame: totalMaterial <= 6,
      materialCount: totalMaterial,
      hasQueens: whiteQueens > 0 || blackQueens > 0,
      complexity: totalMaterial // Higher = more complex
    };
  }

  /**
   * Check if position is critical (mate threat, losing)
   */
  static isCriticalPosition(analysis, ourColor = 'white') {
    if (!analysis.moves || analysis.moves.length === 0) {
      return { isCritical: false, reason: 'no_analysis' };
    }

    const topEval = analysis.moves[0].score;
    if (!topEval) {
      return { isCritical: false, reason: 'no_score' };
    }

    if (topEval.type === 'mate') {
      const movesToMate = Math.abs(topEval.value);
      const isOurMate = topEval.value > 0;
      
      return {
        isCritical: true,
        reason: isOurMate ? 'mate_threat' : 'mate_threat_against',
        movesToMate,
        direction: isOurMate ? 'winning' : 'losing'
      };
    }

    if (topEval.type === 'cp') {
      const eval = topEval.value;
      
      // Consider position critical if very bad or very good
      if (Math.abs(eval) > 500) {
        return {
          isCritical: true,
          reason: 'large_eval_diff',
          evaluation: eval,
          direction: eval > 0 ? 'winning' : 'losing'
        };
      }
    }

    return { isCritical: false, reason: 'normal_position' };
  }
}

module.exports = MoveEvaluator;
