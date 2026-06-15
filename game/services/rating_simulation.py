"""
Rating Simulation System for Realistic Chess Bot Behavior
Provides human-like move selection based on Elo ratings
"""

import random
import math
from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass
from enum import Enum

from .stockfish_wrapper import CandidateMove


class BotPersonality(Enum):
    AGGRESSIVE = "aggressive"
    DEFENSIVE = "defensive"
    TACTICAL = "tactical"
    POSITIONAL = "positional"
    GAMBIT = "gambit"
    BEGINNER = "beginner"
    UNPREDICTABLE = "unpredictable"


class GamePhase(Enum):
    OPENING = "opening"
    MIDDLEGAME = "middlegame"
    ENDGAME = "endgame"


@dataclass
class RatingProfile:
    """Defines bot behavior characteristics based on Elo rating"""
    elo: int
    tactical_vision: float  # 0-1, ability to see tactics
    positional_understanding: float  # 0-1, positional play strength
    endgame_technique: float  # 0-1, endgame skill
    opening_knowledge: float  # 0-1, opening preparation
    calculation_depth: int  # Maximum calculation depth
    blunder_rate: float  # Probability of making serious mistakes
    mistake_rate: float  # Probability of making minor mistakes
    time_pressure: float  # How affected by time pressure
    consistency: float  # How consistent the play is
    creativity: float  # How creative/unusual the moves are


class RatingProfileManager:
    """Manages rating profiles for different Elo levels"""
    
    def __init__(self):
        self.profiles = self._generate_profiles()
    
    def _generate_profiles(self) -> Dict[int, RatingProfile]:
        """Generate rating profiles for different Elo levels"""
        profiles = {}
        
        # Beginner levels (200-800)
        profiles[200] = RatingProfile(
            elo=200, tactical_vision=0.1, positional_understanding=0.05,
            endgame_technique=0.05, opening_knowledge=0.1, calculation_depth=1,
            blunder_rate=0.4, mistake_rate=0.5, time_pressure=0.8,
            consistency=0.3, creativity=0.2
        )
        
        profiles[400] = RatingProfile(
            elo=400, tactical_vision=0.2, positional_understanding=0.1,
            endgame_technique=0.1, opening_knowledge=0.2, calculation_depth=2,
            blunder_rate=0.3, mistake_rate=0.4, time_pressure=0.7,
            consistency=0.4, creativity=0.3
        )
        
        profiles[600] = RatingProfile(
            elo=600, tactical_vision=0.3, positional_understanding=0.2,
            endgame_technique=0.15, opening_knowledge=0.3, calculation_depth=3,
            blunder_rate=0.25, mistake_rate=0.35, time_pressure=0.6,
            consistency=0.5, creativity=0.35
        )
        
        profiles[800] = RatingProfile(
            elo=800, tactical_vision=0.4, positional_understanding=0.3,
            endgame_technique=0.2, opening_knowledge=0.4, calculation_depth=4,
            blunder_rate=0.2, mistake_rate=0.3, time_pressure=0.5,
            consistency=0.6, creativity=0.4
        )
        
        # Intermediate levels (1000-1600)
        profiles[1000] = RatingProfile(
            elo=1000, tactical_vision=0.5, positional_understanding=0.4,
            endgame_technique=0.3, opening_knowledge=0.5, calculation_depth=5,
            blunder_rate=0.15, mistake_rate=0.25, time_pressure=0.4,
            consistency=0.7, creativity=0.45
        )
        
        profiles[1200] = RatingProfile(
            elo=1200, tactical_vision=0.6, positional_understanding=0.5,
            endgame_technique=0.4, opening_knowledge=0.6, calculation_depth=6,
            blunder_rate=0.1, mistake_rate=0.2, time_pressure=0.3,
            consistency=0.75, creativity=0.5
        )
        
        profiles[1400] = RatingProfile(
            elo=1400, tactical_vision=0.7, positional_understanding=0.6,
            endgame_technique=0.5, opening_knowledge=0.7, calculation_depth=7,
            blunder_rate=0.08, mistake_rate=0.15, time_pressure=0.25,
            consistency=0.8, creativity=0.55
        )
        
        profiles[1600] = RatingProfile(
            elo=1600, tactical_vision=0.75, positional_understanding=0.7,
            endgame_technique=0.6, opening_knowledge=0.8, calculation_depth=8,
            blunder_rate=0.06, mistake_rate=0.12, time_pressure=0.2,
            consistency=0.85, creativity=0.6
        )
        
        # Advanced levels (1800-2400)
        profiles[1800] = RatingProfile(
            elo=1800, tactical_vision=0.8, positional_understanding=0.75,
            endgame_technique=0.7, opening_knowledge=0.85, calculation_depth=9,
            blunder_rate=0.04, mistake_rate=0.08, time_pressure=0.15,
            consistency=0.9, creativity=0.65
        )
        
        profiles[2000] = RatingProfile(
            elo=2000, tactical_vision=0.85, positional_understanding=0.8,
            endgame_technique=0.75, opening_knowledge=0.9, calculation_depth=10,
            blunder_rate=0.03, mistake_rate=0.06, time_pressure=0.1,
            consistency=0.92, creativity=0.7
        )
        
        profiles[2200] = RatingProfile(
            elo=2200, tactical_vision=0.9, positional_understanding=0.85,
            endgame_technique=0.8, opening_knowledge=0.95, calculation_depth=11,
            blunder_rate=0.02, mistake_rate=0.04, time_pressure=0.08,
            consistency=0.94, creativity=0.75
        )
        
        profiles[2400] = RatingProfile(
            elo=2400, tactical_vision=0.93, positional_understanding=0.9,
            endgame_technique=0.85, opening_knowledge=0.98, calculation_depth=12,
            blunder_rate=0.015, mistake_rate=0.03, time_pressure=0.06,
            consistency=0.96, creativity=0.8
        )
        
        # Master levels (2600-3000)
        profiles[2600] = RatingProfile(
            elo=2600, tactical_vision=0.95, positional_understanding=0.93,
            endgame_technique=0.9, opening_knowledge=0.99, calculation_depth=13,
            blunder_rate=0.01, mistake_rate=0.02, time_pressure=0.04,
            consistency=0.98, creativity=0.85
        )
        
        profiles[2800] = RatingProfile(
            elo=2800, tactical_vision=0.97, positional_understanding=0.95,
            endgame_technique=0.93, opening_knowledge=1.0, calculation_depth=14,
            blunder_rate=0.008, mistake_rate=0.015, time_pressure=0.03,
            consistency=0.99, creativity=0.9
        )
        
        profiles[3000] = RatingProfile(
            elo=3000, tactical_vision=0.98, positional_understanding=0.97,
            endgame_technique=0.95, opening_knowledge=1.0, calculation_depth=15,
            blunder_rate=0.005, mistake_rate=0.01, time_pressure=0.02,
            consistency=0.995, creativity=0.95
        )
        
        return profiles
    
    def get_profile(self, elo: int) -> RatingProfile:
        """Get rating profile for specific Elo, interpolating between levels"""
        if elo <= 200:
            return self.profiles[200]
        if elo >= 3000:
            return self.profiles[3000]
        
        # Find nearest profiles
        lower_elo = max([e for e in self.profiles.keys() if e <= elo])
        upper_elo = min([e for e in self.profiles.keys() if e >= elo])
        
        if lower_elo == upper_elo:
            return self.profiles[lower_elo]
        
        # Interpolate between profiles
        lower_profile = self.profiles[lower_elo]
        upper_profile = self.profiles[upper_elo]
        
        ratio = (elo - lower_elo) / (upper_elo - lower_elo)
        
        return RatingProfile(
            elo=elo,
            tactical_vision=self._interpolate(lower_profile.tactical_vision, upper_profile.tactical_vision, ratio),
            positional_understanding=self._interpolate(lower_profile.positional_understanding, upper_profile.positional_understanding, ratio),
            endgame_technique=self._interpolate(lower_profile.endgame_technique, upper_profile.endgame_technique, ratio),
            opening_knowledge=self._interpolate(lower_profile.opening_knowledge, upper_profile.opening_knowledge, ratio),
            calculation_depth=int(self._interpolate(lower_profile.calculation_depth, upper_profile.calculation_depth, ratio)),
            blunder_rate=self._interpolate(lower_profile.blunder_rate, upper_profile.blunder_rate, ratio),
            mistake_rate=self._interpolate(lower_profile.mistake_rate, upper_profile.mistake_rate, ratio),
            time_pressure=self._interpolate(lower_profile.time_pressure, upper_profile.time_pressure, ratio),
            consistency=self._interpolate(lower_profile.consistency, upper_profile.consistency, ratio),
            creativity=self._interpolate(lower_profile.creativity, upper_profile.creativity, ratio)
        )
    
    def _interpolate(self, lower: float, upper: float, ratio: float) -> float:
        """Linear interpolation between two values"""
        return lower + (upper - lower) * ratio


class TacticalBlindnessSystem:
    """Simulates tactical awareness based on rating"""
    
    def __init__(self):
        self.tactical_patterns = {
            'fork': {'difficulty': 0.7, 'rating_threshold': 1200},
            'pin': {'difficulty': 0.6, 'rating_threshold': 1000},
            'skewer': {'difficulty': 0.8, 'rating_threshold': 1400},
            'discovered_attack': {'difficulty': 0.9, 'rating_threshold': 1600},
            'removal_of_guard': {'difficulty': 0.85, 'rating_threshold': 1500},
            'zwischenzug': {'difficulty': 0.95, 'rating_threshold': 1800},
            'mate_threat': {'difficulty': 0.5, 'rating_threshold': 800},
            'double_check': {'difficulty': 0.9, 'rating_threshold': 1700}
        }
    
    def should_see_tactic(self, pattern: str, profile: RatingProfile) -> bool:
        """Determine if bot should see a specific tactical pattern"""
        if pattern not in self.tactical_patterns:
            return True
        
        tactic_info = self.tactical_patterns[pattern]
        base_chance = 1.0 - tactic_info['difficulty']
        
        # Adjust based on profile
        tactical_chance = base_chance * profile.tactical_vision
        
        # Add randomness
        return random.random() < tactical_chance
    
    def miss_tactical_defense(self, profile: RatingProfile) -> bool:
        """Determine if bot should miss defending against a tactic"""
        return random.random() > profile.tactical_vision


class HumanLikeBlunderSystem:
    """Simulates human-like mistakes and blunders"""
    
    def __init__(self):
        self.blunder_types = {
            'hang_piece': {'severity': 0.9, 'frequency': 0.3},
            'miss_tactic': {'severity': 0.7, 'frequency': 0.4},
            'poor_trade': {'severity': 0.5, 'frequency': 0.5},
            'king_safety': {'severity': 0.8, 'frequency': 0.3},
            'endgame_error': {'severity': 0.6, 'frequency': 0.4},
            'time_pressure': {'severity': 0.5, 'frequency': 0.2}
        }
    
    def should_make_blunder(self, profile: RatingProfile, time_remaining: float = 1.0) -> Tuple[bool, Optional[str]]:
        """Determine if bot should make a blunder"""
        base_blunder_rate = profile.blunder_rate
        
        # Adjust for time pressure
        if time_remaining < 0.3:  # Less than 30% time remaining
            base_blunder_rate *= (1 + profile.time_pressure * 2)
        
        if random.random() < base_blunder_rate:
            # Select blunder type
            blunder_type = random.choices(
                list(self.blunder_types.keys()),
                weights=[self.blunder_types[bt]['frequency'] for bt in self.blunder_types]
            )[0]
            return True, blunder_type
        
        return False, None
    
    def should_make_mistake(self, profile: RatingProfile, time_remaining: float = 1.0) -> bool:
        """Determine if bot should make a minor mistake"""
        base_mistake_rate = profile.mistake_rate
        
        # Adjust for time pressure
        if time_remaining < 0.5:  # Less than 50% time remaining
            base_mistake_rate *= (1 + profile.time_pressure)
        
        return random.random() < base_mistake_rate


class PersonalitySystem:
    """Implements different playing personalities"""
    
    def __init__(self):
        self.personality_modifiers = {
            BotPersonality.AGGRESSIVE: {
                'material_penalty': 0.3,  # Will sacrifice material for attack
                'king_safety_discount': 0.5,  # Ignores opponent's king safety
                'attack_bonus': 0.4,  # Values attacking moves
                'development_bonus': 0.2
            },
            BotPersonality.DEFENSIVE: {
                'material_penalty': -0.2,  # Values material highly
                'king_safety_bonus': 0.4,  # Values king safety
                'attack_penalty': 0.3,  # Avoids risky attacks
                'solidarity_bonus': 0.3
            },
            BotPersonality.TACTICAL: {
                'tactic_bonus': 0.5,  # Values tactical opportunities
                'complexity_bonus': 0.3,  # Likes complex positions
                'calculation_bonus': 0.2
            },
            BotPersonality.POSITIONAL: {
                'position_bonus': 0.4,  # Values positional advantages
                'structure_bonus': 0.3,  # Values pawn structure
                'long_term_bonus': 0.3
            },
            BotPersonality.GAMBIT: {
                'material_penalty': 0.5,  # Will sacrifice material
                'initiative_bonus': 0.6,  # Values initiative
                'attack_bonus': 0.5,  # Very aggressive
                'risk_tolerance': 0.7
            },
            BotPersonality.BEGINNER: {
                'material_bonus': 0.3,  # Values material too much
                'development_penalty': 0.4,  # Neglects development
                'king_safety_penalty': 0.3,  # Neglects king safety
                'randomness': 0.5
            },
            BotPersonality.UNPREDICTABLE: {
                'randomness': 0.7,  # Makes unexpected moves
                'surprise_bonus': 0.4,  # Likes surprising moves
                'variety_bonus': 0.3
            }
        }
    
    def modify_move_scores(self, moves: List[CandidateMove], personality: BotPersonality, 
                          profile: RatingProfile) -> List[CandidateMove]:
        """Modify move scores based on personality"""
        if personality not in self.personality_modifiers:
            return moves
        
        modifiers = self.personality_modifiers[personality]
        modified_moves = []
        
        for move in moves:
            modified_score = move.score
            
            # Apply personality modifiers
            if 'material_penalty' in modifiers:
                # Check if move sacrifices material
                if self._is_material_sacrifice(move):
                    modified_score -= int(modifiers['material_penalty'] * 100)
            
            if 'attack_bonus' in modifiers:
                if self._is_attacking_move(move):
                    modified_score += int(modifiers['attack_bonus'] * 100)
            
            if 'randomness' in modifiers:
                random_factor = random.gauss(0, modifiers['randomness'] * 50)
                modified_score += int(random_factor)
            
            # Create modified move
            modified_move = CandidateMove(
                move=move.move,
                score=modified_score,
                depth=move.depth,
                nodes=move.nodes,
                time_ms=move.time_ms,
                pv=move.pv
            )
            modified_moves.append(modified_move)
        
        return modified_moves
    
    def _is_material_sacrifice(self, move: CandidateMove) -> bool:
        """Check if move sacrifices material"""
        # Simplified check - in real implementation, would analyze move for material changes
        return random.random() < 0.2  # Placeholder
    
    def _is_attacking_move(self, move: CandidateMove) -> bool:
        """Check if move is attacking"""
        # Simplified check - in real implementation, would analyze move for attacking nature
        return random.random() < 0.3  # Placeholder
