"""
Sample Bot Configurations for Different Elo Levels
Pre-configured bots with specific personalities and behaviors
"""

from .chess_bot_manager import ChessBotManager
from .rating_simulation import BotPersonality


class SampleBots:
    """Pre-configured sample bots for different Elo levels"""
    
    @staticmethod
    def create_beginner_bot() -> ChessBotManager:
        """400 Elo - Beginner bot"""
        bot = ChessBotManager()
        bot.configure_bot(400, BotPersonality.BEGINNER)
        return bot
    
    @staticmethod
    def create_novice_bot() -> ChessBotManager:
        """800 Elo - Novice bot"""
        bot = ChessBotManager()
        bot.configure_bot(800, BotPersonality.BEGINNER)
        return bot
    
    @staticmethod
    def create_intermediate_bot() -> ChessBotManager:
        """1200 Elo - Intermediate bot"""
        bot = ChessBotManager()
        bot.configure_bot(1200, BotPersonality.POSITIONAL)
        return bot
    
    @staticmethod
    def create_advanced_bot() -> ChessBotManager:
        """1800 Elo - Advanced bot"""
        bot = ChessBotManager()
        bot.configure_bot(1800, BotPersonality.TACTICAL)
        return bot
    
    @staticmethod
    def create_expert_bot() -> ChessBotManager:
        """2400 Elo - Expert bot"""
        bot = ChessBotManager()
        bot.configure_bot(2400, BotPersonality.POSITIONAL)
        return bot
    
    @staticmethod
    def create_master_bot() -> ChessBotManager:
        """3000 Elo - Master bot"""
        bot = ChessBotManager()
        bot.configure_bot(3000, BotPersonality.UNPREDICTABLE)
        return bot
    
    @staticmethod
    def create_aggressive_bot(elo: int) -> ChessBotManager:
        """Aggressive bot at specified Elo"""
        bot = ChessBotManager()
        bot.configure_bot(elo, BotPersonality.AGGRESSIVE)
        return bot
    
    @staticmethod
    def create_defensive_bot(elo: int) -> ChessBotManager:
        """Defensive bot at specified Elo"""
        bot = ChessBotManager()
        bot.configure_bot(elo, BotPersonality.DEFENSIVE)
        return bot
    
    @staticmethod
    def create_gambit_bot(elo: int) -> ChessBotManager:
        """Gambit-playing bot at specified Elo"""
        bot = ChessBotManager()
        bot.configure_bot(elo, BotPersonality.GAMBIT)
        return bot


# Bot registry for easy access
BOT_REGISTRY = {
    400: SampleBots.create_beginner_bot,
    800: SampleBots.create_novice_bot,
    1200: SampleBots.create_intermediate_bot,
    1800: SampleBots.create_advanced_bot,
    2400: SampleBots.create_expert_bot,
    3000: SampleBots.create_master_bot,
}


def get_bot_by_elo(elo: int, personality: BotPersonality = None) -> ChessBotManager:
    """Get bot configuration by Elo rating"""
    if elo in BOT_REGISTRY:
        bot = BOT_REGISTRY[elo]()
    else:
        # Create custom bot
        bot = ChessBotManager()
        if personality:
            bot.configure_bot(elo, personality)
        else:
            bot.configure_bot(elo)
    
    return bot


def get_available_bots() -> dict:
    """Get list of available pre-configured bots"""
    return {
        400: {"name": "Beginner", "description": "400 Elo - Learns basic moves", "personality": "beginner"},
        800: {"name": "Novice", "description": "800 Elo - Knows rules but makes mistakes", "personality": "beginner"},
        1200: {"name": "Intermediate", "description": "1200 Elo - Club player level", "personality": "positional"},
        1800: {"name": "Advanced", "description": "1800 Elo - Strong club player", "personality": "tactical"},
        2400: {"name": "Expert", "description": "2400 Elo - National Master level", "personality": "positional"},
        3000: {"name": "Master", "description": "3000 Elo - World Champion level", "personality": "unpredictable"}
    }


# Personality variations for each Elo level
PERSONALITY_VARIATIONS = {
    400: [BotPersonality.BEGINNER],
    800: [BotPersonality.BEGINNER, BotPersonality.UNPREDICTABLE],
    1200: [BotPersonality.POSITIONAL, BotPersonality.TACTICAL, BotPersonality.AGGRESSIVE],
    1800: [BotPersonality.TACTICAL, BotPersonality.POSITIONAL, BotPersonality.AGGRESSIVE, BotPersonality.DEFENSIVE],
    2400: [BotPersonality.POSITIONAL, BotPersonality.TACTICAL, BotPersonality.AGGRESSIVE, BotPersonality.DEFENSIVE, BotPersonality.GAMBIT],
    3000: list(BotPersonality)  # All personalities available at master level
}


def get_bot_personalities(elo: int) -> list:
    """Get available personalities for specific Elo level"""
    for threshold in sorted(PERSONALITY_VARIATIONS.keys(), reverse=True):
        if elo >= threshold:
            return PERSONALITY_VARIATIONS[threshold]
    return [BotPersonality.BEGINNER]
