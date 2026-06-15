/**
 * Sample Bot Configurations
 * Pre-configured bots at different rating levels with distinct personalities
 * 
 * Elo Ranges:
 * 200-400: Beginner
 * 400-800: Weak
 * 800-1200: Intermediate
 * 1200-1600: Advanced
 * 1600-2000: Expert
 * 2000+: Master
 */

const BotManager = require('./botManager');

const BOT_CONFIGS = {
  // === BEGINNER LEVEL (300 Elo) ===
  NOVICE: {
    id: 'bot_novice_300',
    name: 'Novice',
    elo: 300,
    color: null, // Set dynamically
    personality: 'beginner',
    description: 'Complete beginner. Makes very poor moves, hangs pieces frequently.',
    skillLevel: 1,
    style: 'No real strategy - essentially random moves'
  },

  // === WEAK LEVEL (600 Elo) ===
  BEGINNER: {
    id: 'bot_beginner_600',
    name: 'Beginner',
    elo: 600,
    color: null,
    personality: 'unpredictable',
    description: 'Weak player. Frequently blunders, misses simple tactics.',
    skillLevel: 3,
    style: 'Unpredictable with occasional decent moves'
  },

  KNIGHT_LEARNER: {
    id: 'bot_knight_learner_700',
    name: 'Knight Learner',
    elo: 700,
    color: null,
    personality: 'tactical',
    description: 'Beginning to understand tactical ideas but execution is poor.',
    skillLevel: 4,
    style: 'Tries for tactics but often misses the best continuation'
  },

  // === INTERMEDIATE LEVEL (1000 Elo) ===
  INTERMEDIATE: {
    id: 'bot_intermediate_1000',
    name: 'Intermediate',
    elo: 1000,
    color: null,
    personality: 'positional',
    description: 'Solid intermediate player. Understands basic strategy.',
    skillLevel: 7,
    style: 'Positional understanding, occasional tactical oversights'
  },

  ROOK_PLAYER: {
    id: 'bot_rook_1050',
    name: 'Rook Player',
    elo: 1050,
    color: null,
    personality: 'aggressive',
    description: 'Aggressive intermediate player who loves attacking.',
    skillLevel: 8,
    style: 'Seeks checks and attacks, sometimes overextends'
  },

  // === ADVANCED LEVEL (1400 Elo) ===
  ADVANCED: {
    id: 'bot_advanced_1400',
    name: 'Advanced',
    elo: 1400,
    color: null,
    personality: 'positional',
    description: 'Good player with strong positional understanding.',
    skillLevel: 11,
    style: 'Strong positional play with solid tactics'
  },

  TACTICAL_MASTER: {
    id: 'bot_tactical_1350',
    name: 'Tactical Master',
    elo: 1350,
    color: null,
    personality: 'tactical',
    description: 'Excellent at finding tactical shots and combinations.',
    skillLevel: 10,
    style: 'Brilliant tactical play, sometimes misses quiet positional moves'
  },

  DEFENSIVE_WALL: {
    id: 'bot_defensive_1300',
    name: 'Defensive Wall',
    elo: 1300,
    color: null,
    personality: 'defensive',
    description: 'Solid defender who avoids risky moves.',
    skillLevel: 10,
    style: 'Careful, defensive play - hard to break through'
  },

  // === EXPERT LEVEL (1800 Elo) ===
  EXPERT: {
    id: 'bot_expert_1800',
    name: 'Expert',
    elo: 1800,
    color: null,
    personality: 'positional',
    description: 'Very strong player with deep positional understanding.',
    skillLevel: 15,
    style: 'Excellent strategic and tactical vision'
  },

  GAMBIT_PLAYER: {
    id: 'bot_gambit_1750',
    name: 'Gambit Player',
    elo: 1750,
    color: null,
    personality: 'gambit',
    description: 'Loves sacrificing material for initiative.',
    skillLevel: 14,
    style: 'Sacrificial, attacking style - expects good compensation'
  },

  FORTRESS_BUILDER: {
    id: 'bot_fortress_1850',
    name: 'Fortress Builder',
    elo: 1850,
    color: null,
    personality: 'defensive',
    description: 'Master of defensive setups and held positions.',
    skillLevel: 15,
    style: 'Constructs impenetrable defenses from bad positions'
  },

  // === MASTER LEVEL (2400 Elo) ===
  MASTER: {
    id: 'bot_master_2400',
    name: 'Master',
    elo: 2400,
    color: null,
    personality: 'tactical',
    description: 'Master-strength player. Plays near-perfect chess.',
    skillLevel: 20,
    style: 'Exceptional calculation and position evaluation'
  },

  POSITIONAL_WIZARD: {
    id: 'bot_positional_2350',
    name: 'Positional Wizard',
    elo: 2350,
    color: null,
    personality: 'positional',
    description: 'Master-level positional understanding.',
    skillLevel: 20,
    style: 'Subtle positional dominance from equal positions'
  },

  // === GRANDMASTER LEVEL (3000 Elo) ===
  GRANDMASTER: {
    id: 'bot_grandmaster_3000',
    name: 'Grandmaster',
    elo: 3000,
    color: null,
    personality: 'aggressive',
    description: 'Superhuman strength. Plays almost perfect chess.',
    skillLevel: 20,
    style: 'Finds the only winning moves in critical positions'
  }
};

/**
 * Get all available bot configurations
 */
function getAllBots() {
  return Object.values(BOT_CONFIGS);
}

/**
 * Get bot by ID
 */
function getBotConfig(botId) {
  return Object.values(BOT_CONFIGS).find(bot => bot.id === botId);
}

/**
 * Get bots by Elo range
 */
function getBotsByEloRange(minElo, maxElo) {
  return Object.values(BOT_CONFIGS).filter(bot => 
    bot.elo >= minElo && bot.elo <= maxElo
  );
}

/**
 * Get random bot
 */
function getRandomBot() {
  const bots = Object.values(BOT_CONFIGS);
  return bots[Math.floor(Math.random() * bots.length)];
}

/**
 * Create a bot manager instance for a specific bot
 */
async function createBotManager(botConfig, stockfishPath = 'stockfish', playerColor = 'white') {
  const config = {
    ...botConfig,
    color: playerColor
  };

  const manager = new BotManager(config, stockfishPath);
  await manager.initialize();
  return manager;
}

/**
 * Get bot by difficulty name
 */
function getBotByDifficulty(difficulty) {
  const difficultyMap = {
    'easy': BOT_CONFIGS.BEGINNER,
    'beginner': BOT_CONFIGS.BEGINNER,
    'intermediate': BOT_CONFIGS.INTERMEDIATE,
    'medium': BOT_CONFIGS.ADVANCED,
    'advanced': BOT_CONFIGS.ADVANCED,
    'expert': BOT_CONFIGS.EXPERT,
    'hard': BOT_CONFIGS.EXPERT,
    'master': BOT_CONFIGS.MASTER,
    'grandmaster': BOT_CONFIGS.GRANDMASTER
  };

  return difficultyMap[difficulty.toLowerCase()] || BOT_CONFIGS.INTERMEDIATE;
}

module.exports = {
  BOT_CONFIGS,
  getAllBots,
  getBotConfig,
  getBotsByEloRange,
  getRandomBot,
  createBotManager,
  getBotByDifficulty
};
