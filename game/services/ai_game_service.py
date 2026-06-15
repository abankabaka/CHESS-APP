"""
AI Game Service - Integration layer for Stockfish-based chess bots
Connects the realistic bot system with the Django chess application
"""

import json
import logging
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass, asdict

try:
    import chess
    Board = chess.Board
    Move = chess.Move
    from .chess_bot_manager import ChessBotManager, GameState, GamePhase, BotMove
    from .bot_configurations import get_bot_by_elo, get_available_bots, get_bot_personalities
    from .rating_simulation import BotPersonality
    AI_SERVICES_AVAILABLE = True
except ImportError as e:
    # Fallback to basic functionality without AI services
    print(f"Warning: AI services disabled due to import error: {e}")
    Board = None
    Move = None
    ChessBotManager = None
    GameState = None
    GamePhase = None
    BotMove = None
    get_bot_by_elo = None
    get_available_bots = None
    get_bot_personalities = None
    BotPersonality = None
    AI_SERVICES_AVAILABLE = False


logger = logging.getLogger(__name__)


@dataclass
class AIMoveRequest:
    """Request structure for AI move calculation"""
    game_id: str
    fen: str
    move_number: int
    time_remaining: float
    time_increment: float
    bot_elo: int
    bot_personality: str = "positional"
    move_history: List[str] = None


@dataclass
class AIMoveResponse:
    """Response structure for AI move calculation"""
    move: str
    confidence: float
    thinking_time: float
    analysis_depth: int
    is_blunder: bool
    is_mistake: bool
    should_resign: bool = False
    should_offer_draw: bool = False
    bot_info: Dict = None


class AIGameService:
    """
    Service for managing AI games with realistic bot behavior
    """
    
    def __init__(self, stockfish_path: str = "stockfish"):
        self.stockfish_path = stockfish_path
        self.active_bots: Dict[str, ChessBotManager] = {}
        self.bot_cache: Dict[str, ChessBotManager] = {}
        self.max_cache_size = 10
        
    def get_ai_move(self, request: AIMoveRequest) -> AIMoveResponse:
        """Get AI move for the current position"""
        if not AI_SERVICES_AVAILABLE:
            return self._create_fallback_response(request, "AI services not available")
        
        try:
            # Get or create bot instance
            bot = self._get_bot_instance(request.bot_elo, request.bot_personality)
            
            # Convert personality string to enum
            personality = self._parse_personality(request.bot_personality)
            
            # Configure bot if needed
            if bot.elo != request.bot_elo or bot.personality != personality:
                bot.configure_bot(request.bot_elo, personality)
            
            # Create game state
            game_state = self._create_game_state(request)
            
            # Get bot move
            bot_move = bot.get_move(game_state)
            
            # Check for resignation/draw offers
            should_resign = bot.should_resign(game_state)
            should_offer_draw = bot.should_offer_draw(game_state)
            
            # Create response
            response = AIMoveResponse(
                move=bot_move.move,
                confidence=bot_move.confidence,
                thinking_time=bot_move.thinking_time,
                analysis_depth=bot_move.analysis_depth,
                is_blunder=bot_move.is_blunder,
                is_mistake=bot_move.is_mistake,
                should_resign=should_resign,
                should_offer_draw=should_offer_draw,
                bot_info=self._get_bot_info(bot)
            )
            
            # Update bot move history
            bot.update_move_history(bot_move)
            
            return response
            
        except Exception as e:
            logger.error(f"Error getting AI move: {e}")
            return self._create_fallback_response(request, str(e))
    
    def _get_bot_instance(self, elo: int, personality: str) -> ChessBotManager:
        """Get or create bot instance"""
        cache_key = f"{elo}_{personality}"
        
        # Check cache first
        if cache_key in self.bot_cache:
            return self.bot_cache[cache_key]
        
        # Create new bot
        personality_enum = self._parse_personality(personality)
        bot = get_bot_by_elo(elo, personality_enum)
        
        # Initialize bot
        if not bot.initialize():
            logger.error(f"Failed to initialize bot for Elo {elo}")
            raise Exception("Bot initialization failed")
        
        # Cache management
        if len(self.bot_cache) >= self.max_cache_size:
            # Remove oldest bot from cache
            oldest_key = next(iter(self.bot_cache))
            old_bot = self.bot_cache.pop(oldest_key)
            old_bot.shutdown()
        
        self.bot_cache[cache_key] = bot
        return bot
    
    def _parse_personality(self, personality: str) -> BotPersonality:
        """Parse personality string to enum"""
        try:
            return BotPersonality(personality.lower())
        except ValueError:
            return BotPersonality.POSITIONAL
    
    def _create_game_state(self, request: AIMoveRequest) -> GameState:
        """Create game state from request"""
        board = Board(request.fen)
        
        # Determine game phase
        material_count = len(board.piece_set())
        phase = self._determine_game_phase(request.move_number, material_count)
        
        # Calculate material balance
        material_balance = self._calculate_material_balance(board)
        
        # Check if in check
        is_in_check = board.is_check()
        
        return GameState(
            fen=request.fen,
            move_number=request.move_number,
            time_remaining=request.time_remaining,
            time_increment=request.time_increment,
            phase=phase,
            is_in_check=is_in_check,
            material_balance=material_balance,
            last_move=request.move_history[-1] if request.move_history else None
        )
    
    def _determine_game_phase(self, move_number: int, material_count: int) -> GamePhase:
        """Determine current game phase"""
        if move_number < 10:
            return GamePhase.OPENING
        elif material_count > 20:
            return GamePhase.MIDDLEGAME
        else:
            return GamePhase.ENDGAME
    
    def _calculate_material_balance(self, board: Board) -> int:
        """Calculate material balance from board position"""
        piece_values = {
            'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9, 'k': 0,
            'P': -1, 'N': -3, 'B': -3, 'R': -5, 'Q': -9, 'K': 0
        }
        
        balance = 0
        for piece in board.piece_map().values():
            piece_symbol = piece.symbol()
            balance += piece_values.get(piece_symbol, 0)
        
        return balance * 100  # Convert to centipawns
    
    def _get_bot_info(self, bot: ChessBotManager) -> Dict:
        """Get bot information for response"""
        return {
            "elo": bot.elo,
            "personality": bot.personality.value,
            "tactical_vision": bot.profile.tactical_vision,
            "positional_understanding": bot.profile.positional_understanding,
            "endgame_technique": bot.profile.endgame_technique,
            "calculation_depth": bot.profile.calculation_depth,
            "blunder_rate": bot.profile.blunder_rate,
            "mistake_rate": bot.profile.mistake_rate
        }
    
    def _create_fallback_response(self, request: AIMoveRequest, error_message: str = "AI failed") -> AIMoveResponse:
        """Create fallback response when AI fails"""
        if not AI_SERVICES_AVAILABLE:
            return AIMoveResponse(
                move="e2e4",  # Default opening move
                confidence=0.1,
                thinking_time=0.5,
                analysis_depth=1,
                is_blunder=True,
                is_mistake=True,
                bot_info={"error": error_message}
            )
        
        try:
            # Get a legal move from the position
            board = Board(request.fen)
            legal_moves = list(board.legal_moves)
            
            if legal_moves:
                # Choose first legal move as fallback
                fallback_move = legal_moves[0].uci()
            else:
                # No legal moves (shouldn't happen in normal play)
                fallback_move = "0000"  # Null move
            
            return AIMoveResponse(
                move=fallback_move,
                confidence=0.1,
                thinking_time=0.5,
                analysis_depth=1,
                is_blunder=True,
                is_mistake=True,
                bot_info={"error": error_message}
            )
        except Exception:
            return AIMoveResponse(
                move="e2e4",  # Default opening move
                confidence=0.1,
                thinking_time=0.5,
                analysis_depth=1,
                is_blunder=True,
                is_mistake=True,
                bot_info={"error": error_message}
            )
    
    def get_available_bots(self) -> Dict:
        """Get list of available bot configurations"""
        if not AI_SERVICES_AVAILABLE:
            return {"error": "AI services not available"}
        return get_available_bots()
    
    def get_bot_personalities(self, elo: int) -> List[str]:
        """Get available personalities for specific Elo level"""
        if not AI_SERVICES_AVAILABLE:
            return ["positional"]  # Default fallback
        personalities = get_bot_personalities(elo)
        return [p.value for p in personalities]
    
    def validate_move(self, fen: str, move: str) -> bool:
        """Validate if move is legal in position"""
        if not AI_SERVICES_AVAILABLE:
            return True  # Assume valid if chess library not available
        
        try:
            board = Board(fen)
            move_obj = Move.from_uci(move)
            return move_obj in board.legal_moves
        except Exception:
            return False
    
    def evaluate_position(self, fen: str, depth: int = 15) -> int:
        """Get position evaluation"""
        if not AI_SERVICES_AVAILABLE:
            return 0  # Neutral evaluation if AI services not available
        
        try:
            # Create temporary bot for evaluation
            bot = ChessBotManager(self.stockfish_path)
            if bot.initialize():
                evaluation = bot.stockfish.evaluate_position(fen, depth)
                bot.shutdown()
                return evaluation
        except Exception as e:
            logger.error(f"Error evaluating position: {e}")
        
        return 0
    
    def cleanup(self):
        """Cleanup bot instances"""
        for bot in self.bot_cache.values():
            bot.shutdown()
        self.bot_cache.clear()
        
        for bot in self.active_bots.values():
            bot.shutdown()
        self.active_bots.clear()


# Singleton instance for the application
ai_service = AIGameService()
