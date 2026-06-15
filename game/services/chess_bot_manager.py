"""
Chess Bot Manager - Main orchestrator for realistic chess bot behavior
Combines Stockfish analysis with rating simulation and personality systems
"""

import random
import time
import math
from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass
from enum import Enum

from .stockfish_wrapper import StockfishWrapper, CandidateMove
from .rating_simulation import (
    RatingProfileManager, RatingProfile, BotPersonality, GamePhase,
    TacticalBlindnessSystem, HumanLikeBlunderSystem, PersonalitySystem
)


@dataclass
class BotMove:
    move: str
    confidence: float
    thinking_time: float
    analysis_depth: int
    is_blunder: bool = False
    is_mistake: bool = False
    personality_modifier: float = 0.0


@dataclass
class GameState:
    fen: str
    move_number: int
    time_remaining: float
    time_increment: float
    phase: GamePhase
    is_in_check: bool
    material_balance: int
    last_move: Optional[str] = None


class ChessBotManager:
    """
    Main chess bot manager that orchestrates realistic bot behavior
    """
    
    def __init__(self, stockfish_path: str = "stockfish"):
        self.stockfish = StockfishWrapper(stockfish_path)
        self.rating_manager = RatingProfileManager()
        self.tactical_system = TacticalBlindnessSystem()
        self.blunder_system = HumanLikeBlunderSystem()
        self.personality_system = PersonalitySystem()
        
        # Bot configuration
        self.elo = 1200
        self.personality = BotPersonality.POSITIONAL
        self.profile = self.rating_manager.get_profile(self.elo)
        
        # Game state tracking
        self.move_history = []
        self.time_spent = 0.0
        self.consecutive_mistakes = 0
        
        # Anti-engine features
        self.anti_engine_mode = True
        self.max_consistency = 0.95
        
    def initialize(self) -> bool:
        """Initialize chess bot system"""
        return self.stockfish.start()
    
    def shutdown(self):
        """Shutdown chess bot system"""
        self.stockfish.stop()
    
    def configure_bot(self, elo: int, personality: BotPersonality = BotPersonality.POSITIONAL):
        """Configure bot with specific Elo and personality"""
        self.elo = elo
        self.personality = personality
        self.profile = self.rating_manager.get_profile(elo)
        
        # Configure Stockfish based on profile
        elo_success = self.stockfish.set_elo(elo)
        if not elo_success:
            print(f"Warning: Failed to set Stockfish Elo to {elo}")
        
        self.stockfish.set_skill_level(min(20, max(0, int(elo / 150))))
        self.stockfish.set_depth(self.profile.calculation_depth)
        
        # Add debug info
        print(f"Bot configured: Elo={elo}, Personality={personality.value}, Depth={self.profile.calculation_depth}")
    
    def get_move(self, game_state: GameState) -> BotMove:
        """Get bot's move for current position"""
        start_time = time.time()
        
        # Analyze position with Stockfish
        self.stockfish.set_position(game_state.fen)
        
        # Get candidate moves
        num_candidates = min(5, max(3, int(self.profile.tactical_vision * 5) + 1))
        candidates = self.stockfish.get_top_moves(
            multipv=num_candidates,
            depth=self.profile.calculation_depth,
            time_ms=self._calculate_thinking_time(game_state)
        )
        
        if not candidates:
            # Fallback to any legal move
            return self._get_fallback_move(game_state)
        
        # Apply personality modifiers
        modified_candidates = self.personality_system.modify_move_scores(
            candidates, self.personality, self.profile
        )
        
        # Filter and select move based on rating
        selected_move = self._select_realistic_move(modified_candidates, game_state)
        
        # Apply mistake injection
        final_move = self._inject_mistakes(selected_move, game_state)
        
        # Calculate thinking time
        thinking_time = time.time() - start_time
        thinking_time = self._simulate_thinking_time(thinking_time, game_state)
        
        return BotMove(
            move=final_move.move,
            confidence=self._calculate_confidence(final_move, candidates),
            thinking_time=thinking_time,
            analysis_depth=final_move.depth,
            is_blunder=final_move.is_blunder,
            is_mistake=final_move.is_mistake,
            personality_modifier=getattr(final_move, 'personality_modifier', 0.0)
        )
    
    def _calculate_thinking_time(self, game_state: GameState) -> int:
        """Calculate thinking time based on profile and game state"""
        base_time = 1000  # 1 second base
        
        # Adjust based on rating
        time_factor = 1.0 + (self.elo / 1000)
        
        # Adjust based on game phase
        if game_state.phase == GamePhase.OPENING:
            time_factor *= 0.8  # Less time in opening
        elif game_state.phase == GamePhase.ENDGAME:
            time_factor *= 1.2  # More time in endgame
        
        # Adjust based on time remaining
        if game_state.time_remaining < 60:  # Less than 1 minute
            time_factor *= 0.5
        elif game_state.time_remaining < 300:  # Less than 5 minutes
            time_factor *= 0.7
        
        # Add randomness
        time_factor *= random.uniform(0.8, 1.2)
        
        return int(base_time * time_factor)
    
    def _select_realistic_move(self, candidates: List[CandidateMove], game_state: GameState) -> CandidateMove:
        """Select move based on rating and realistic behavior"""
        if not candidates:
            return candidates[0] if candidates else None
        
        # Calculate move selection probabilities
        probabilities = self._calculate_move_probabilities(candidates)
        
        # Select move probabilistically
        selected_candidate = random.choices(candidates, weights=probabilities)[0]
        
        return selected_candidate
    
    def _calculate_move_probabilities(self, candidates: List[CandidateMove]) -> List[float]:
        """Calculate selection probabilities for candidate moves"""
        if not candidates:
            return []
        
        # Base probabilities on score difference
        best_score = max(c.score for c in candidates)
        probabilities = []
        
        for candidate in candidates:
            score_diff = best_score - candidate.score
            
            # Lower-rated players more likely to choose suboptimal moves
            if self.elo < 1200:
                # High randomness for beginners
                if score_diff < 50:
                    prob = 0.8
                elif score_diff < 100:
                    prob = 0.6
                elif score_diff < 200:
                    prob = 0.4
                else:
                    prob = 0.2
            elif self.elo < 1800:
                # Moderate randomness for intermediates
                if score_diff < 30:
                    prob = 0.9
                elif score_diff < 80:
                    prob = 0.7
                elif score_diff < 150:
                    prob = 0.5
                else:
                    prob = 0.3
            else:
                # Low randomness for advanced players
                if score_diff < 20:
                    prob = 0.95
                elif score_diff < 50:
                    prob = 0.85
                elif score_diff < 100:
                    prob = 0.7
                else:
                    prob = 0.5
            
            # Apply consistency factor
            prob *= self.profile.consistency
            
            # Apply anti-engine randomness
            if self.anti_engine_mode and self.elo > 2000:
                prob *= random.uniform(0.85, 1.0)
            
            probabilities.append(max(0.1, prob))
        
        return probabilities
    
    def _inject_mistakes(self, move: CandidateMove, game_state: GameState) -> CandidateMove:
        """Inject human-like mistakes based on profile"""
        # Check for blunders
        should_blunder, blunder_type = self.blunder_system.should_make_blunder(
            self.profile, game_state.time_remaining / 300.0  # Normalize time
        )
        
        if should_blunder and blunder_type:
            move.is_blunder = True
            move.score = self._create_blunder_move(move, blunder_type, game_state)
            return move
        
        # Check for mistakes
        if self.blunder_system.should_make_mistake(self.profile, game_state.time_remaining / 300.0):
            move.is_mistake = True
            move.score = self._create_mistake_move(move, game_state)
            return move
        
        return move
    
    def _create_blunder_move(self, move: CandidateMove, blunder_type: str, game_state: GameState) -> int:
        """Create a blunder move based on type"""
        blunder_penalty = random.randint(200, 800)  # Significant score loss
        
        if blunder_type == 'hang_piece':
            return move.score - blunder_penalty
        elif blunder_type == 'miss_tactic':
            return move.score - blunder_penalty * 0.7
        elif blunder_type == 'poor_trade':
            return move.score - blunder_penalty * 0.5
        elif blunder_type == 'king_safety':
            return move.score - blunder_penalty * 0.8
        elif blunder_type == 'endgame_error':
            return move.score - blunder_penalty * 0.6
        else:
            return move.score - blunder_penalty
    
    def _create_mistake_move(self, move: CandidateMove, game_state: GameState) -> int:
        """Create a minor mistake"""
        mistake_penalty = random.randint(50, 200)  # Minor score loss
        return move.score - mistake_penalty
    
    def _simulate_thinking_time(self, actual_time: float, game_state: GameState) -> float:
        """Simulate human-like thinking time"""
        base_time = 1.0 + (self.elo / 2000)  # Higher rating = more thinking time
        
        # Adjust for complexity
        if game_state.is_in_check:
            base_time *= 1.5
        if game_state.phase == GamePhase.MIDDLEGAME:
            base_time *= 1.2
        
        # Add randomness
        time_variation = random.uniform(0.5, 1.5)
        simulated_time = base_time * time_variation
        
        # Ensure minimum time
        return max(0.5, min(simulated_time, 10.0))
    
    def _calculate_confidence(self, selected_move: CandidateMove, all_candidates: List[CandidateMove]) -> float:
        """Calculate confidence in selected move"""
        if not all_candidates or len(all_candidates) == 1:
            return 0.9
        
        best_score = max(c.score for c in all_candidates)
        score_diff = best_score - selected_move.score
        
        # Confidence based on how close to best move
        if score_diff < 10:
            confidence = 0.9
        elif score_diff < 50:
            confidence = 0.8
        elif score_diff < 100:
            confidence = 0.7
        elif score_diff < 200:
            confidence = 0.6
        else:
            confidence = 0.5
        
        # Adjust based on rating
        confidence *= (1.0 - (3000 - self.elo) / 6000)
        
        return min(0.95, max(0.3, confidence))
    
    def _get_fallback_move(self, game_state: GameState) -> BotMove:
        """Get fallback move when analysis fails"""
        # This would normally use chess.js to get legal moves
        # For now, return a dummy move
        return BotMove(
            move="e2e4",  # Default move
            confidence=0.3,
            thinking_time=1.0,
            analysis_depth=1,
            is_mistake=True
        )
    
    def should_resign(self, game_state: GameState) -> bool:
        """Determine if bot should resign"""
        if self.elo < 1000:
            # Beginners rarely resign
            return False
        
        # Check material deficit
        if game_state.material_balance < -500:  # Down by more than 5 pawns
            resignation_probability = 0.3
        elif game_state.material_balance < -900:  # Down by more than 9 pawns
            resignation_probability = 0.6
        else:
            resignation_probability = 0.1
        
        # Adjust based on rating
        resignation_probability *= (self.elo / 3000)
        
        # Check position evaluation
        evaluation = self.stockfish.evaluate_position(game_state.fen, depth=10)
        if evaluation < -500:  # Very bad position
            resignation_probability += 0.3
        
        return random.random() < resignation_probability
    
    def should_offer_draw(self, game_state: GameState) -> bool:
        """Determine if bot should offer draw"""
        # Only offer draw in equal or slightly better positions
        evaluation = self.stockfish.evaluate_position(game_state.fen, depth=10)
        
        if abs(evaluation) < 50:  # Equal position
            draw_probability = 0.2
        elif abs(evaluation) < 100:  # Slightly better/worse
            draw_probability = 0.1
        else:
            draw_probability = 0.05
        
        # Adjust based on time pressure
        if game_state.time_remaining < 60:
            draw_probability *= 2.0
        
        # Adjust based on rating
        draw_probability *= (self.elo / 3000)
        
        return random.random() < draw_probability
    
    def get_game_phase(self, move_number: int, material_count: int) -> GamePhase:
        """Determine current game phase"""
        if move_number < 10:
            return GamePhase.OPENING
        elif material_count > 20:  # Lots of pieces still on board
            return GamePhase.MIDDLEGAME
        else:
            return GamePhase.ENDGAME
    
    def update_move_history(self, move: BotMove):
        """Update move history for adaptive behavior"""
        self.move_history.append(move)
        
        # Track consecutive mistakes
        if move.is_blunder or move.is_mistake:
            self.consecutive_mistakes += 1
        else:
            self.consecutive_mistakes = 0
        
        # Adaptive difficulty - reduce mistakes if too many consecutive
        if self.consecutive_mistakes > 3 and self.elo > 1000:
            self.profile.mistake_rate *= 0.8
            self.profile.blunder_rate *= 0.8
