/**
 * Bot Manager
 * Orchestrates the complete bot move selection pipeline
 * Manages: Stockfish analysis, move evaluation, rating-based selection, personality, mistakes
 */

const StockfishWrapper = require('./stockfishWrapper');
const MoveEvaluator = require('./moveEvaluator');
const RatingBasedSelector = require('./ratingBasedSelector');
const PersonalitySystem = require('./personalitySystem');
const MistakeInjector = require('./mistakeInjector');
const Chess = require('chess.js').Chess;

class BotManager {
  constructor(botConfig, stockfishPath = 'stockfish') {
    this.config = botConfig;
    this.stockfish = new StockfishWrapper(stockfishPath);
    this.moveHistory = [];
    this.lastAnalysis = null;
    this.isInitialized = false;
  }

  /**
   * Initialize the bot and Stockfish
   */
  async initialize() {
    try {
      await this.stockfish.init();
      this.isInitialized = true;
      console.log(`Bot "${this.config.name}" initialized with Elo ${this.config.elo}`);
    } catch (err) {
      console.error('Failed to initialize bot:', err);
      throw err;
    }
  }

  /**
   * Main entry point: Get next move for current position
   */
  async getMove(fen, moveNumber = 1, timeRemaining = 3000) {
    if (!this.isInitialized) {
      throw new Error('Bot not initialized. Call initialize() first.');
    }

    try {
      // Step 1: Calculate thinking time and depth
      const analysis = await this.analyzePosition(fen, moveNumber, timeRemaining);
      this.lastAnalysis = analysis;

      if (!analysis || !analysis.candidates || analysis.candidates.length === 0) {
        throw new Error('No valid moves found');
      }

      // Step 2: Get context about the position
      const context = this.buildPositionContext(fen, analysis, moveNumber);

      // Step 3: Select move based on rating
      let selectedMove = RatingBasedSelector.selectMove(
        analysis.candidates,
        this.config.elo,
        context
      );

      // Step 4: Apply personality modifier
      if (this.config.personality) {
        const personalityMove = PersonalitySystem.applyPersonality(
          analysis.candidates,
          this.config.personality
        );
        // 60% personality, 40% rating-based
        if (Math.random() < 0.6) {
          selectedMove = personalityMove;
        }
      }

      // Step 5: Inject mistakes based on rating and context
      if (MistakeInjector.shouldMakeMistake(this.config.elo, context)) {
        const mistakeType = MistakeInjector.getMistakeType(this.config.elo, context);
        const mistakeMove = MistakeInjector.injectMistake(
          analysis.candidates,
          this.config.elo,
          mistakeType,
          context
        );

        if (mistakeMove) {
          console.log(`Bot ${this.config.name} made a ${mistakeType}`);
          selectedMove = mistakeMove;
        }
      }

      // Step 6: Validate move
      if (!selectedMove) {
        selectedMove = analysis.candidates[0].move;
      }

      // Record move
      this.moveHistory.push({
        move: selectedMove,
        elo: this.config.elo,
        personality: this.config.personality,
        analysis: analysis,
        timestamp: Date.now()
      });

      return {
        move: selectedMove,
        thinking: {
          depth: analysis.depth,
          movetime: analysis.movetime,
          candidates: analysis.candidates.slice(0, 3)
        },
        reasoning: this.getMoveReasoning(selectedMove, analysis),
        evaluation: analysis.candidates[0]?.evaluation
      };

    } catch (err) {
      console.error('Error getting move:', err);
      throw err;
    }
  }

  /**
   * Analyze position using Stockfish
   */
  async analyzePosition(fen, moveNumber, timeRemaining) {
    // Calculate thinking time
    let thinkingTime = RatingBasedSelector.calculateThinkingTime(
      this.config.elo,
      false,
      timeRemaining
    );

    // Reduce thinking time early game for faster play
    if (moveNumber < 5) {
      thinkingTime *= 0.5;
    }

    const context = { isCritical: false };
    const isCritical = this.detectCriticalPosition(fen);

    if (isCritical) {
      thinkingTime *= 1.5;
      context.isCritical = true;
    }

    // Cap thinking time
    thinkingTime = Math.min(thinkingTime, timeRemaining - 500);

    const depth = RatingBasedSelector.getDepthForElo(this.config.elo);

    try {
      const analysis = await this.stockfish.analyzePosition(fen, {
        depth,
        movetime: Math.max(100, thinkingTime),
        elo: RatingBasedSelector.getStockfishEloForBot(this.config.elo)
      });

      // Extract candidates
      const candidates = MoveEvaluator.getCandidateMoves(analysis, 5);

      return {
        bestmove: analysis.bestmove,
        candidates,
        depth,
        movetime: Math.max(100, thinkingTime),
        analysis
      };

    } catch (err) {
      console.error('Stockfish analysis error:', err);
      // Return dummy analysis on error
      return {
        bestmove: null,
        candidates: [],
        depth: 0,
        movetime: 0
      };
    }
  }

  /**
   * Build context about current position
   */
  buildPositionContext(fen, analysis, moveNumber) {
    const game = new Chess(fen);
    const board = game.board();

    // Count pieces
    let whitePieces = 0, blackPieces = 0;
    board.forEach(row => {
      row.forEach(square => {
        if (!square) return;
        if (square.color === 'w') whitePieces++;
        else blackPieces++;
      });
    });

    const context = {
      moveNumber,
      isOpeningPhase: moveNumber <= 30,
      isEndgame: Math.max(whitePieces, blackPieces) <= 7,
      isCheck: game.in_check(),
      isCheckmate: game.in_checkmate(),
      isStalemate: game.in_stalemate(),
      tacticalThemes: MoveEvaluator.analyzeTactics(analysis, fen),
      endgame: MoveEvaluator.evaluateEndgameDifficulty(fen),
      isCritical: analysis?.candidates[0]?.evaluation?.isMate || false
    };

    return context;
  }

  /**
   * Detect if position is critical (mate threat, losing)
   */
  detectCriticalPosition(fen) {
    const game = new Chess(fen);
    
    // Check for checks
    if (game.in_check()) {
      return true;
    }

    // Check for low material
    const pieces = game.board().flat().filter(p => p).length;
    if (pieces < 10) {
      return true;
    }

    return false;
  }

  /**
   * Get textual reasoning for the selected move
   */
  getMoveReasoning(selectedMove, analysis) {
    const topMove = analysis.candidates[0];
    
    if (!topMove) {
      return 'Limited analysis available.';
    }

    const reasons = [];

    // Evaluation-based reasoning
    if (topMove.evaluation?.type === 'mate') {
      reasons.push(`Mate in ${topMove.evaluation.movesToMate}`);
    } else if (topMove.evaluation?.type === 'centipawn') {
      const eval = topMove.evaluation.value;
      if (eval > 300) {
        reasons.push('Winning position');
      } else if (eval > 100) {
        reasons.push('Strong advantage');
      } else if (eval > -100) {
        reasons.push('Roughly equal');
      } else if (eval > -300) {
        reasons.push('Slightly worse');
      } else {
        reasons.push('Losing position');
      }
    }

    // Elo-based reasoning
    if (this.config.elo < 800) {
      reasons.push('(Blunder tendency at low rating)');
    }

    // Personality reasoning
    if (this.config.personality) {
      reasons.push(`(${this.config.personality} style)`);
    }

    return reasons.join(' • ');
  }

  /**
   * Should bot resign?
   */
  shouldResign(fen, evaluation = null) {
    if (!this.lastAnalysis || !this.lastAnalysis.candidates[0]) {
      return false;
    }

    const eval = evaluation || this.lastAnalysis.candidates[0].evaluation;
    return MistakeInjector.shouldResignEarly(this.config.elo, eval);
  }

  /**
   * Should bot offer draw?
   */
  shouldOfferDraw(evaluation = null) {
    if (!this.lastAnalysis || !this.lastAnalysis.candidates[0]) {
      return false;
    }

    const eval = evaluation || this.lastAnalysis.candidates[0].evaluation;
    const moveCount = this.moveHistory.length;

    return MistakeInjector.shouldOfferDraw(this.config.elo, eval, moveCount);
  }

  /**
   * Get bot stats for game record
   */
  getStats() {
    return {
      name: this.config.name,
      elo: this.config.elo,
      personality: this.config.personality,
      color: this.config.color,
      movesPlayed: this.moveHistory.length,
      averageThinkingTime: this.getAverageThinkingTime(),
      lastMove: this.moveHistory[this.moveHistory.length - 1] || null
    };
  }

  /**
   * Calculate average thinking time
   */
  getAverageThinkingTime() {
    if (this.moveHistory.length === 0) return 0;
    const totalTime = this.moveHistory.reduce((sum, m) => sum + (m.analysis?.movetime || 0), 0);
    return totalTime / this.moveHistory.length;
  }

  /**
   * Clean up Stockfish
   */
  cleanup() {
    if (this.stockfish) {
      this.stockfish.quit();
    }
  }
}

module.exports = BotManager;
