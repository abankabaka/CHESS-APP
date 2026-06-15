/**
 * Mistake Injector
 * Injects realistic human-like mistakes based on bot rating
 * Implements tactical blindness, endgame errors, time pressure mistakes, etc.
 */

const Chess = require('chess.js').Chess;

class MistakeInjector {
  /**
   * Determine if a mistake should be made
   */
  static shouldMakeMistake(elo, context = {}) {
    const mistakeChance = this.getMistakeChance(elo, context);
    return Math.random() < mistakeChance;
  }

  /**
   * Get mistake probability based on Elo and context
   */
  static getMistakeChance(elo, context = {}) {
    let baseChance = Math.max(0, (2500 - elo) / 2500 * 0.5); // 0-50% base
    
    // Increase for tactical blindness
    if (context.isTactical && elo < 1400) {
      baseChance *= 1.5; // More likely to miss tactics
    }

    // Increase for endgame difficulty
    if (context.isEndgame && elo < 1600) {
      baseChance *= 1.3; // More likely to fail endgame
    }

    // Increase for time pressure
    if (context.isTimePressure && elo < 1800) {
      baseChance *= 2.0; // Much more likely under time
    }

    // Reduce for critical positions (even weak bots try in critical positions)
    if (context.isCritical && baseChance > 0.2) {
      baseChance *= 0.7;
    }

    return Math.min(1, baseChance);
  }

  /**
   * Inject a tactical blindness mistake
   * Bot fails to see forcing moves, tactics, checks
   */
  static getTacticalBlindnessMove(candidates, context) {
    if (candidates.length === 0) return null;

    // Filter out checking and capturing moves
    const quietMoves = candidates.filter(c => {
      const pv = c.pv || '';
      return !pv.includes('+') && !pv.includes('x');
    });

    if (quietMoves.length === 0) {
      return candidates[0].move; // Must play a forcing move
    }

    // Pick weakest quiet move
    return quietMoves[quietMoves.length - 1].move;
  }

  /**
   * Inject a piece hanging mistake
   * Low-rated bots fail to protect pieces
   */
  static getPieceHangingMove(candidates, fen) {
    if (candidates.length === 0) return null;

    // Pick a move that loses material
    const losingMoves = candidates.filter(c => {
      if (c.evaluation?.type === 'centipawn') {
        return c.evaluation.value < -100; // Loses material
      }
      return false;
    });

    if (losingMoves.length > 0) {
      return losingMoves[0].move;
    }

    // No losing moves available, pick worst move
    return candidates[candidates.length - 1].move;
  }

  /**
   * Inject a fork/skewer missing mistake
   * Bot doesn't see tactical patterns
   */
  static getForkMissingMove(candidates, fen) {
    if (candidates.length === 0) return null;

    // Most weak bots just play the moves without seeing the pattern
    // We simulate this by ignoring obvious checks/captures that set up forks
    return candidates[Math.floor(Math.random() * Math.min(3, candidates.length))].move;
  }

  /**
   * Inject a mate threat missing mistake
   * Low-rated bots fail to defend mate threats
   */
  static getMateDefenseFailure(candidates, fen) {
    if (candidates.length === 0) return null;

    // Play a move that doesn't defend against mate threat
    // This is simulated by picking non-optimal moves
    const defensiveMoves = candidates.filter(c => {
      const pv = c.pv || '';
      return pv.includes('+') || pv.includes('#');
    });

    // If there are defending moves, ignore them
    if (defensiveMoves.length > 0 && defensiveMoves.length < candidates.length) {
      const safeIndex = Math.floor(Math.random() * (candidates.length - defensiveMoves.length));
      let idx = 0;
      for (let i = 0; i < candidates.length; i++) {
        if (!defensiveMoves.some(d => d.move === candidates[i].move)) {
          if (idx === safeIndex) return candidates[i].move;
          idx++;
        }
      }
    }

    return candidates[candidates.length - 1].move;
  }

  /**
   * Inject king safety mistake
   * Bot ignores exposing their own king
   */
  static getKingSafetyBlunder(candidates, fen) {
    if (candidates.length === 0) return null;

    // Pick moves that expose king but might be considered "normal"
    return candidates[Math.floor(Math.random() * candidates.length)].move;
  }

  /**
   * Inject bad trade mistake
   * Bot accepts unfavorable trades
   */
  static getBadTradeMove(candidates) {
    if (candidates.length === 0) return null;

    // Look for trades that are bad for the bot
    const trades = candidates.filter(c => {
      if (c.evaluation?.type === 'centipawn') {
        return c.evaluation.value < -50 && c.evaluation.value > -300;
      }
      return false;
    });

    if (trades.length > 0) {
      return trades[0].move;
    }

    return candidates[candidates.length - 1].move;
  }

  /**
   * Inject simple endgame mistake
   * Bot plays terrible endgames (wrong technique)
   */
  static getEndgameMistake(candidates, fen) {
    if (candidates.length === 0) return null;

    // In endgame, just pick sub-optimal move
    return candidates[Math.floor(Math.random() * Math.min(2, candidates.length))].move;
  }

  /**
   * Inject time pressure mistake
   * Bot makes blunders when under time pressure
   */
  static getTimePressureMistake(candidates) {
    if (candidates.length === 0) return null;

    // Under time pressure, play first available move (might be bad)
    const random = Math.floor(Math.random() * candidates.length);
    return candidates[random].move;
  }

  /**
   * Inject resignation mistake
   * Bot resigns or accepts draw too easily
   */
  static shouldResignEarly(elo, evaluation) {
    if (elo > 1800) return false; // Strong bots don't resign early

    if (evaluation?.type === 'mate') {
      if (evaluation.movesToMate < 10 && elo < 1200) {
        return true; // Weak bots resign on mate
      }
    }

    if (evaluation?.type === 'centipawn') {
      const eval = evaluation.value;
      
      // Resign threshold decreases with Elo
      const resignThreshold = -1500 + (elo - 200) * (700 / 2800);
      
      if (eval < resignThreshold && Math.random() < 0.3) {
        return true;
      }
    }

    return false;
  }

  /**
   * Determine if bot should offer draw
   */
  static shouldOfferDraw(elo, evaluation, moveCount) {
    // Stronger bots less likely to offer early draws
    const drawChance = Math.max(0, (1600 - elo) / 1600 * 0.3);

    if (evaluation?.type === 'centipawn') {
      const eval = Math.abs(evaluation.value);
      
      // Likely to offer if position is roughly equal and game is long
      if (eval < 50 && moveCount > 40) {
        return Math.random() < drawChance;
      }
    }

    return false;
  }

  /**
   * Get appropriate mistake type for situation
   */
  static getMistakeType(elo, context = {}) {
    const mistakeTypes = [];

    // Tactical blindness more common in lower ratings
    if (context.isTactical) {
      mistakeTypes.push({
        type: 'tactical_blindness',
        weight: Math.max(0, (1400 - elo) / 1400)
      });
    }

    // Piece hanging at all levels
    mistakeTypes.push({
      type: 'piece_hanging',
      weight: Math.max(0, (2500 - elo) / 2500 * 0.8)
    });

    // Endgame mistakes for mid-level
    if (context.isEndgame) {
      mistakeTypes.push({
        type: 'endgame_mistake',
        weight: Math.max(0, (1800 - elo) / 1800 * 0.6)
      });
    }

    // Time pressure mistakes
    if (context.isTimePressure) {
      mistakeTypes.push({
        type: 'time_pressure',
        weight: Math.max(0, (2000 - elo) / 2000 * 0.7)
      });
    }

    // King safety for weak bots
    if (elo < 1000) {
      mistakeTypes.push({
        type: 'king_safety',
        weight: 0.2
      });
    }

    // Select mistake type by weight
    const totalWeight = mistakeTypes.reduce((sum, m) => sum + m.weight, 0);
    if (totalWeight === 0) return 'random';

    let random = Math.random() * totalWeight;
    for (const mistakeType of mistakeTypes) {
      random -= mistakeType.weight;
      if (random <= 0) {
        return mistakeType.type;
      }
    }

    return mistakeTypes[0].type;
  }

  /**
   * Inject mistake into move selection
   */
  static injectMistake(candidates, elo, mistakeType, context = {}) {
    if (!candidates || candidates.length === 0) return null;

    switch (mistakeType) {
      case 'tactical_blindness':
        return this.getTacticalBlindnessMove(candidates, context);
      case 'piece_hanging':
        return this.getPieceHangingMove(candidates, context.fen);
      case 'fork_missing':
        return this.getForkMissingMove(candidates, context.fen);
      case 'mate_defense':
        return this.getMateDefenseFailure(candidates, context.fen);
      case 'king_safety':
        return this.getKingSafetyBlunder(candidates, context.fen);
      case 'bad_trade':
        return this.getBadTradeMove(candidates);
      case 'endgame_mistake':
        return this.getEndgameMistake(candidates, context.fen);
      case 'time_pressure':
        return this.getTimePressureMistake(candidates);
      default:
        // Random move
        return candidates[Math.floor(Math.random() * candidates.length)].move;
    }
  }
}

module.exports = MistakeInjector;
