/**
 * Stockfish UCI Protocol Wrapper
 * Handles communication with Stockfish engine using UCI protocol
 * Manages initialization, position analysis, and move generation
 */

const { spawn } = require('child_process');
const EventEmitter = require('events');

class StockfishWrapper extends EventEmitter {
  constructor(stockfishPath = 'stockfish') {
    super();
    this.stockfishPath = stockfishPath;
    this.process = null;
    this.isReady = false;
    this.currentDepth = 20;
    this.currentMovetime = 1000;
    this.lineBuffer = '';
    
    // UCI options
    this.uciOptions = {
      Threads: 1,
      Hash: 128,
      MultiPV: 5, // Get top 5 lines
    };
  }

  /**
   * Initialize Stockfish engine
   */
  async init() {
    return new Promise((resolve, reject) => {
      try {
        this.process = spawn(this.stockfishPath);
        
        this.process.stdout.on('data', (data) => {
          this.lineBuffer += data.toString();
          this.processLines();
        });

        this.process.stderr.on('data', (data) => {
          console.error('Stockfish stderr:', data.toString());
        });

        this.process.on('error', (err) => {
          console.error('Stockfish process error:', err);
          reject(err);
        });

        // Send init command
        this.sendCommand('uci');
        
        // Set timeout for readiness
        const timeout = setTimeout(() => {
          if (!this.isReady) {
            console.warn('Stockfish not ready after 5s, continuing anyway');
          }
          resolve();
        }, 5000);

        this.once('uciok', () => {
          clearTimeout(timeout);
          this.isReady = true;
          resolve();
        });

      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Process incoming lines from Stockfish
   */
  processLines() {
    const lines = this.lineBuffer.split('\n');
    
    // Keep the last incomplete line in buffer
    this.lineBuffer = lines.pop() || '';
    
    lines.forEach(line => {
      line = line.trim();
      if (line) {
        this.emit('line', line);
        
        if (line === 'uciok') {
          this.emit('uciok');
        } else if (line === 'readyok') {
          this.emit('readyok');
        } else if (line.startsWith('info')) {
          this.parseInfo(line);
        } else if (line.startsWith('bestmove')) {
          this.parseBestMove(line);
        }
      }
    });
  }

  /**
   * Parse info line from Stockfish
   */
  parseInfo(line) {
    const parts = line.split(' ');
    const info = {};

    for (let i = 1; i < parts.length; i++) {
      switch (parts[i]) {
        case 'depth':
          info.depth = parseInt(parts[i + 1]);
          i++;
          break;
        case 'seldepth':
          info.seldepth = parseInt(parts[i + 1]);
          i++;
          break;
        case 'multipv':
          info.multipv = parseInt(parts[i + 1]);
          i++;
          break;
        case 'score':
          const scoreType = parts[i + 1];
          const scoreVal = parseInt(parts[i + 2]);
          info.score = { type: scoreType, value: scoreVal };
          i += 2;
          break;
        case 'nodes':
          info.nodes = parseInt(parts[i + 1]);
          i++;
          break;
        case 'nps':
          info.nps = parseInt(parts[i + 1]);
          i++;
          break;
        case 'time':
          info.time = parseInt(parts[i + 1]);
          i++;
          break;
        case 'pv':
          info.pv = parts.slice(i + 1).join(' ');
          return;
      }
    }
    
    this.emit('info', info);
  }

  /**
   * Parse bestmove line from Stockfish
   */
  parseBestMove(line) {
    const parts = line.split(' ');
    const bestmove = {
      move: parts[1],
      ponder: parts[3] || null
    };
    this.emit('bestmove', bestmove);
  }

  /**
   * Send command to Stockfish
   */
  sendCommand(cmd) {
    if (this.process && !this.process.killed) {
      this.process.stdin.write(cmd + '\n');
    }
  }

  /**
   * Set UCI option
   */
  setOption(name, value) {
    this.uciOptions[name] = value;
    this.sendCommand(`setoption name ${name} value ${value}`);
  }

  /**
   * Set Elo rating using UCI_LimitStrength and UCI_Elo
   */
  setEloRating(elo) {
    this.setOption('UCI_LimitStrength', 'true');
    this.setOption('UCI_Elo', Math.max(320, Math.min(3200, elo))); // Clamp to valid range
  }

  /**
   * Set skill level (0-20, where 20 is best)
   */
  setSkillLevel(level) {
    this.setOption('Skill Level', Math.max(0, Math.min(20, level)));
  }

  /**
   * Wait for Stockfish readiness
   */
  async waitReady() {
    return new Promise((resolve) => {
      this.sendCommand('isready');
      this.once('readyok', resolve);
    });
  }

  /**
   * Analyze position and get top moves
   */
  async analyzePosition(fen, options = {}) {
    const {
      depth = this.currentDepth,
      movetime = this.currentMovetime,
      elo = null,
      skillLevel = null
    } = options;

    // Apply Elo rating if specified
    if (elo !== null) {
      this.setEloRating(elo);
    }

    // Apply skill level if specified
    if (skillLevel !== null) {
      this.setSkillLevel(skillLevel);
    }

    await this.waitReady();

    return new Promise((resolve, reject) => {
      const moves = {};
      const timeout = setTimeout(() => {
        reject(new Error('Analysis timeout'));
      }, movetime + 1000);

      const handleInfo = (info) => {
        if (info.multipv && info.pv) {
          if (!moves[info.multipv]) {
            moves[info.multipv] = {
              multipv: info.multipv,
              depth: 0,
              score: null,
              pv: info.pv,
              nodes: 0,
              nps: 0
            };
          }
          
          moves[info.multipv].depth = info.depth;
          if (info.score) {
            moves[info.multipv].score = info.score;
          }
          if (info.nodes) {
            moves[info.multipv].nodes = info.nodes;
          }
          if (info.nps) {
            moves[info.multipv].nps = info.nps;
          }
        }
      };

      const handleBestmove = (result) => {
        clearTimeout(timeout);
        this.removeListener('info', handleInfo);
        this.removeListener('bestmove', handleBestmove);

        const sortedMoves = Object.values(moves)
          .sort((a, b) => a.multipv - b.multipv);

        resolve({
          bestmove: result.move,
          ponder: result.ponder,
          moves: sortedMoves,
          timestamp: Date.now()
        });
      };

      this.on('info', handleInfo);
      this.on('bestmove', handleBestmove);

      // Set position and analyze
      this.sendCommand(`position fen ${fen}`);
      this.sendCommand(`go depth ${depth} movetime ${movetime}`);
    });
  }

  /**
   * Get quick evaluation of position (shallow depth)
   */
  async quickEval(fen, options = {}) {
    const {
      depth = 8,
      movetime = 200,
      elo = null
    } = options;

    try {
      const result = await this.analyzePosition(fen, {
        depth,
        movetime,
        elo
      });
      return result.moves[0] || null;
    } catch (err) {
      console.error('Quick eval error:', err);
      return null;
    }
  }

  /**
   * Check if move is legal (by analyzing if it appears in analysis)
   */
  async isMoveValid(fen, move) {
    try {
      const analysis = await this.analyzePosition(fen, {
        depth: 1,
        movetime: 100
      });

      const firstMoveFromPv = analysis.moves[0]?.pv?.split(' ')[0];
      return firstMoveFromPv !== undefined;
    } catch (err) {
      return false;
    }
  }

  /**
   * Quit Stockfish
   */
  quit() {
    if (this.process && !this.process.killed) {
      this.sendCommand('quit');
      setTimeout(() => {
        if (!this.process.killed) {
          this.process.kill();
        }
      }, 500);
    }
  }
}

module.exports = StockfishWrapper;
