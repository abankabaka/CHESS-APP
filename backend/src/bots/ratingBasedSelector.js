/**
 * Rating-Based Move Selector
 * Selects moves based on Elo rating and evaluation
 * Implements probability distribution for move selection at different skill levels
 */

class RatingBasedSelector {
  /**
   * Select move based on bot rating
   * @param {Array} candidates - Candidate moves with scores
   * @param {number} elo - Bot Elo rating
   * @param {Object} context - Game context (tactics, position type, etc)
   * @returns {string} Selected move in UCI format
   */
  static selectMove(candidates, elo, context = {}) {
    if (!candidates || candidates.length === 0) {
      return null;
    }

    // Rating brackets determine behavior
    if (elo < 400) {
      return this.selectBeginner(candidates);
    } else if (elo < 800) {
      return this.selectWeak(candidates);
    } else if (elo < 1200) {
      return this.selectIntermediate(candidates);
    } else if (elo < 1600) {
      return this.selectAdvanced(candidates);
    } else if (elo < 2000) {
      return this.selectExpert(candidates);
    } else {
      return this.selectMaster(candidates);
    }
  }

  /**
   * Beginner level (200-400): Very weak play
   * Makes terrible moves frequently, rarely sees tactics
   */
  static selectBeginner(candidates) {
    if (candidates.length === 0) return null;

    // Weighted random selection from all moves (heavily favor bad ones)
    const weights = candidates.map((_, idx) => {
      // Heavily weight lower-ranked moves
      return 1 / (idx + 1) ** 2;
    });

    return this.weightedRandomSelection(candidates, weights);
  }

  /**
   * Weak level (400-800): Blunders frequently
   * Misses obvious tactics, hangs pieces, poor positional understanding
   */
  static selectWeak(candidates) {
    if (candidates.length === 0) return null;

    // 40% chance of blunder (pick random move)
    if (Math.random() < 0.4) {
      return candidates[Math.floor(Math.random() * candidates.length)].move;
    }

    // 60% chance of semi-reasonable move (weighted towards first few)
    const weights = candidates.map((_, idx) => {
      return 1 / (idx + 1);
    });

    return this.weightedRandomSelection(candidates, weights);
  }

  /**
   * Intermediate level (800-1200): Inconsistent play
   * Sometimes sees tactics, makes occasional blunders
   */
  static selectIntermediate(candidates) {
    if (candidates.length === 0) return null;

    // 20% chance of blunder
    if (Math.random() < 0.2) {
      return candidates[Math.floor(Math.random() * Math.min(3, candidates.length))].move;
    }

    // 80% decent moves, slight preference for best
    const weights = candidates.map((_, idx) => {
      // Sharper preference for top moves
      return Math.exp(-idx * 0.5);
    });

    return this.weightedRandomSelection(candidates, weights);
  }

  /**
   * Advanced level (1200-1600): Good positional understanding
   * Rarely blunders, understands tactics, occasional suboptimal moves
   */
  static selectAdvanced(candidates) {
    if (candidates.length === 0) return null;

    // 5% chance of suboptimal choice
    if (Math.random() < 0.05) {
      return candidates[Math.floor(Math.random() * Math.min(2, candidates.length))].move;
    }

    // Strong preference for best moves
    const weights = candidates.map((_, idx) => {
      return Math.exp(-idx * 1.0);
    });

    return this.weightedRandomSelection(candidates, weights);
  }

  /**
   * Expert level (1600-2000): Very strong play
   * Excellent tactics and strategy, rarely makes mistakes
   */
  static selectExpert(candidates) {
    if (candidates.length === 0) return null;

    // 1% chance of suboptimal move
    if (Math.random() < 0.01) {
      const idx = Math.floor(Math.random() * candidates.length);
      return candidates[idx].move;
    }

    // Very strong preference for best move
    const weights = candidates.map((_, idx) => {
      return Math.exp(-idx * 1.5);
    });

    return this.weightedRandomSelection(candidates, weights);
  }

  /**
   * Master level (2000+): Near-perfect play
   * Always plays strongest moves, occasionally varies for variety
   */
  static selectMaster(candidates) {
    if (candidates.length === 0) return null;

    // Almost always plays best move
    if (Math.random() < 0.95) {
      return candidates[0].move;
    }

    // Slight variation with second-best occasionally
    const weights = candidates.map((_, idx) => {
      return Math.exp(-idx * 2.0);
    });

    return this.weightedRandomSelection(candidates, weights);
  }

  /**
   * Weighted random selection from candidates
   */
  static weightedRandomSelection(candidates, weights) {
    if (candidates.length === 0) return null;
    if (candidates.length === 1) return candidates[0].move;

    // Normalize weights
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    const normalizedWeights = weights.map(w => w / totalWeight);

    // Cumulative weights for selection
    const cumWeights = [];
    let sum = 0;
    normalizedWeights.forEach(w => {
      sum += w;
      cumWeights.push(sum);
    });

    // Random selection
    const rand = Math.random();
    for (let i = 0; i < cumWeights.length; i++) {
      if (rand < cumWeights[i]) {
        return candidates[i].move;
      }
    }

    return candidates[candidates.length - 1].move;
  }

  /**
   * Adjust selection probability based on game phase
   */
  static adjustForGamePhase(candidates, moveNumber, elo) {
    // Opening phase (moves 1-15)
    if (moveNumber <= 30) {
      return this.selectWithOpeningKnowledge(candidates, elo);
    }

    // Endgame phase (< 7 pieces)
    if (this.isEndgame(candidates[0]?.context)) {
      return this.selectWithEndgameSkill(candidates, elo);
    }

    // Middlegame
    return candidates[0].move;
  }

  /**
   * Opening knowledge scaling
   */
  static selectWithOpeningKnowledge(candidates, elo) {
    // Lower elo = more likely to deviate from best opening move
    const deviationChance = Math.max(0, 1 - (elo / 2000));
    
    if (Math.random() < deviationChance) {
      // Pick a random candidate in opening
      const idx = Math.floor(Math.random() * Math.min(3, candidates.length));
      return candidates[idx].move;
    }

    return candidates[0].move;
  }

  /**
   * Endgame skill scaling
   */
  static selectWithEndgameSkill(candidates, elo) {
    // Lower elo = endgame mistakes
    const mistakeChance = Math.max(0, (2000 - elo) / 2000 * 0.3);

    if (Math.random() < mistakeChance) {
      const idx = Math.floor(Math.random() * candidates.length);
      return candidates[idx].move;
    }

    return candidates[0].move;
  }

  /**
   * Check if position is endgame
   */
  static isEndgame(context) {
    return context && context.endgame && context.endgame.isEndgame;
  }

  /**
   * Calculate thinking time based on position criticality
   */
  static calculateThinkingTime(elo, isCritical = false, timeRemaining = 3000) {
    // Base thinking time derived from Elo
    let baseTime = 100 + (elo - 200) * (2000 / 2800); // 100-2100ms range
    
    // Increase for critical positions
    if (isCritical) {
      baseTime *= 1.5;
    }

    // Don't exceed time remaining
    return Math.min(baseTime, timeRemaining - 500);
  }

  /**
   * Get appropriate search depth for Elo
   */
  static getDepthForElo(elo) {
    if (elo < 400) return 4;      // Beginner
    if (elo < 800) return 6;      // Weak
    if (elo < 1200) return 8;     // Intermediate
    if (elo < 1600) return 12;    // Advanced
    if (elo < 2000) return 16;    // Expert
    return 20;                     // Master
  }

  /**
   * Get appropriate Stockfish Skill Level
   */
  static getSkillLevelForElo(elo) {
    // Stockfish Skill Level: 0-20
    const skillLevel = (elo - 200) / 2800 * 20;
    return Math.max(0, Math.min(20, skillLevel));
  }

  /**
   * Get Stockfish Elo rating (limited to available range)
   */
  static getStockfishEloForBot(elo) {
    // Stockfish supports 320-3200 Elo
    return Math.max(320, Math.min(3200, elo));
  }
}

module.exports = RatingBasedSelector;
