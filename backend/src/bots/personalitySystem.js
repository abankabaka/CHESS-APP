/**
 * Personality System
 * Gives bots distinct playing styles beyond just Elo rating
 * Personalities: aggressive, defensive, tactical, positional, gambit, beginner, unpredictable
 */

class PersonalitySystem {
  static PERSONALITIES = {
    AGGRESSIVE: 'aggressive',
    DEFENSIVE: 'defensive',
    TACTICAL: 'tactical',
    POSITIONAL: 'positional',
    GAMBIT: 'gambit',
    BEGINNER: 'beginner',
    UNPREDICTABLE: 'unpredictable'
  };

  /**
   * Apply personality modifier to move selection
   */
  static applyPersonality(candidates, personality) {
    if (!candidates || candidates.length === 0) return null;

    switch (personality) {
      case this.PERSONALITIES.AGGRESSIVE:
        return this.selectAggressiveMove(candidates);
      case this.PERSONALITIES.DEFENSIVE:
        return this.selectDefensiveMove(candidates);
      case this.PERSONALITIES.TACTICAL:
        return this.selectTacticalMove(candidates);
      case this.PERSONALITIES.POSITIONAL:
        return this.selectPositionalMove(candidates);
      case this.PERSONALITIES.GAMBIT:
        return this.selectGambitMove(candidates);
      case this.PERSONALITIES.BEGINNER:
        return this.selectBeginnerMove(candidates);
      case this.PERSONALITIES.UNPREDICTABLE:
        return this.selectUnpredictableMove(candidates);
      default:
        return candidates[0].move;
    }
  }

  /**
   * Aggressive: Prefers checks, captures, and risky attacks
   */
  static selectAggressiveMove(candidates) {
    // Prioritize checking moves
    const checkingMoves = candidates.filter(c => 
      c.evaluation?.type === 'mate' || 
      (c.pv && c.pv.includes('+'))
    );

    if (checkingMoves.length > 0) {
      return checkingMoves[0].move;
    }

    // Prefer captures
    const capturingMoves = candidates.filter(c =>
      c.pv && c.pv.includes('x')
    );

    if (capturingMoves.length > 0) {
      return capturingMoves[0].move;
    }

    // Take best move
    return candidates[0].move;
  }

  /**
   * Defensive: Prefers solid moves, avoids risks, defends threats
   */
  static selectDefensiveMove(candidates) {
    // Filter out very risky moves (negative evaluations)
    const solidMoves = candidates.filter(c => {
      if (c.evaluation?.type === 'centipawn') {
        return c.evaluation.value > -50; // Avoid losing moves
      }
      return true;
    });

    if (solidMoves.length > 0) {
      return solidMoves[0].move;
    }

    return candidates[0].move;
  }

  /**
   * Tactical: Prefers forcing moves, tactics, combinations
   */
  static selectTacticalMove(candidates) {
    // Score moves by forcing nature
    const tacticalScores = candidates.map((c, idx) => {
      let score = 0;

      // Mate threats (highest priority)
      if (c.evaluation?.isMate) {
        score += 1000;
      }

      // Checks
      if (c.pv && c.pv.includes('+')) {
        score += 100;
      }

      // Multi-move combinations
      const pvMoves = c.pv?.split(' ') || [];
      if (pvMoves.length >= 3) {
        score += 50;
      }

      // Captures
      if (c.pv && c.pv.includes('x')) {
        score += 30;
      }

      return { move: c.move, score };
    });

    return tacticalScores.reduce((a, b) => a.score > b.score ? a : b).move;
  }

  /**
   * Positional: Prefers strategic moves, pawn structure, control
   */
  static selectPositionalMove(candidates) {
    // Prefer quieter, positional moves with good evaluation
    // Usually the top moves in calm positions are positional
    
    // Avoid forcing moves when unnecessary
    const quietMoves = candidates.filter(c => {
      const pv = c.pv || '';
      return !pv.includes('+') && !pv.includes('x') && !c.evaluation?.isMate;
    });

    if (quietMoves.length > 0) {
      return quietMoves[0].move;
    }

    return candidates[0].move;
  }

  /**
   * Gambit: Sacrifices material for initiative
   */
  static selectGambitMove(candidates) {
    // Prefer moves that sacrifice material but have good follow-up
    const gambits = candidates.filter(c => {
      if (c.evaluation?.type === 'centipawn') {
        // Material sacrifice (negative eval) but still playable
        return c.evaluation.value < 0 && c.evaluation.value > -300;
      }
      return false;
    });

    if (gambits.length > 0) {
      return gambits[0].move;
    }

    // If no gambits available, prefer aggressive moves
    return this.selectAggressiveMove(candidates);
  }

  /**
   * Beginner: Randomly picks from available moves
   */
  static selectBeginnerMove(candidates) {
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)].move;
  }

  /**
   * Unpredictable: Random selection with occasional brilliant moves
   */
  static selectUnpredictableMove(candidates) {
    if (candidates.length === 0) return null;

    // 30% play best move
    if (Math.random() < 0.3) {
      return candidates[0].move;
    }

    // 70% random selection
    return candidates[Math.floor(Math.random() * candidates.length)].move;
  }

  /**
   * Get personality description
   */
  static getPersonalityDescription(personality) {
    const descriptions = {
      [this.PERSONALITIES.AGGRESSIVE]: 
        'Seeks checks, attacks, and sharp positions. Willing to take risks.',
      [this.PERSONALITIES.DEFENSIVE]:
        'Solid, careful play. Avoids unnecessary risks and defends threats.',
      [this.PERSONALITIES.TACTICAL]:
        'Excellent at tactical shots, combinations, and forcing moves.',
      [this.PERSONALITIES.POSITIONAL]:
        'Prefers positional maneuvering, pawn structure, and strategic depth.',
      [this.PERSONALITIES.GAMBIT]:
        'Sacrifices material for initiative and attacking chances.',
      [this.PERSONALITIES.BEGINNER]:
        'Unpredictable moves with limited understanding of chess principles.',
      [this.PERSONALITIES.UNPREDICTABLE]:
        'Varies play randomly; occasionally brilliant, sometimes questionable.'
    };

    return descriptions[personality] || 'Unknown personality';
  }

  /**
   * Combine multiple personality traits
   */
  static combinePersonalities(primary, secondary, blend = 0.3) {
    // 70% primary, 30% secondary
    const shouldUseSecondary = Math.random() < blend;

    if (shouldUseSecondary && secondary) {
      return secondary;
    }

    return primary;
  }

  /**
   * Get personality recommendations for Elo rating
   */
  static getRecommendedPersonality(elo) {
    if (elo < 400) return this.PERSONALITIES.BEGINNER;
    if (elo < 800) return this.PERSONALITIES.UNPREDICTABLE;
    if (elo < 1200) return this.PERSONALITIES.TACTICAL;
    if (elo < 1600) return this.PERSONALITIES.POSITIONAL;
    if (elo < 2000) return this.PERSONALITIES.AGGRESSIVE;
    return this.PERSONALITIES.AGGRESSIVE;
  }
}

module.exports = PersonalitySystem;
