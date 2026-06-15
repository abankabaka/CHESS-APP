"""
Fallback chess engine for when Stockfish is not available
Implements basic chess logic with different skill levels
"""

import random
import chess
from typing import List, Optional
from dataclasses import dataclass


@dataclass
class EngineMove:
    move: str
    score: int
    depth: int
    nodes: int = 0
    time_ms: int = 0
    pv: List[str] = None


class FallbackChessEngine:
    """Fallback chess engine with configurable skill levels"""
    
    def __init__(self):
        self.board = None
        self.skill_level = 10  # 1-20 scale
        self.opening_book = self._create_opening_book()
        self.endgame_knowledge = True
    
    def _create_opening_book(self) -> dict:
        """Create simple opening book"""
        return {
            "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1": [
                "e2e4", "d2d4", "g1f3", "c2c4"
            ],
            # Add more opening positions as needed
        }
    
    def set_position(self, fen: str):
        """Set board position"""
        try:
            self.board = chess.Board(fen)
        except Exception:
            self.board = chess.Board()
    
    def set_skill_level(self, level: int):
        """Set engine skill level (1-20)"""
        self.skill_level = max(1, min(20, level))
    
    def get_top_moves(self, multipv: int = 1, depth: int = 10) -> List[EngineMove]:
        """Get top moves with different skill levels"""
        if not self.board:
            return []
        
        legal_moves = list(self.board.legal_moves)
        if not legal_moves:
            return []
        
        moves = []
        
        # Different behavior based on skill level
        if self.skill_level <= 5:
            # Beginner - mostly random moves
            selected_moves = random.sample(legal_moves, min(multipv, len(legal_moves)))
            for move in selected_moves:
                score = self._evaluate_move(move, True)  # Simple evaluation
                moves.append(EngineMove(
                    move=move.uci(),
                    score=score,
                    depth=1,
                    pv=[move.uci()]
                ))
        
        elif self.skill_level <= 10:
            # Intermediate - basic evaluation
            evaluated_moves = []
            for move in legal_moves:
                score = self._evaluate_move(move, False)
                evaluated_moves.append((move, score))
            
            # Sort by score and take top moves
            evaluated_moves.sort(key=lambda x: x[1], reverse=True)
            for move, score in evaluated_moves[:multipv]:
                moves.append(EngineMove(
                    move=move.uci(),
                    score=score,
                    depth=min(depth, 5),
                    pv=[move.uci()]
                ))
        
        elif self.skill_level <= 15:
            # Advanced - better evaluation
            evaluated_moves = []
            for move in legal_moves:
                score = self._evaluate_move_advanced(move)
                evaluated_moves.append((move, score))
            
            evaluated_moves.sort(key=lambda x: x[1], reverse=True)
            for move, score in evaluated_moves[:multipv]:
                moves.append(EngineMove(
                    move=move.uci(),
                    score=score,
                    depth=min(depth, 10),
                    pv=[move.uci()]
                ))
        
        else:
            # Expert - best evaluation
            evaluated_moves = []
            for move in legal_moves:
                score = self._evaluate_move_expert(move)
                evaluated_moves.append((move, score))
            
            evaluated_moves.sort(key=lambda x: x[1], reverse=True)
            for move, score in evaluated_moves[:multipv]:
                moves.append(EngineMove(
                    move=move.uci(),
                    score=score,
                    depth=depth,
                    pv=[move.uci()]
                ))
        
        return moves
    
    def _evaluate_move(self, move: chess.Move, simple: bool = False) -> int:
        """Simple move evaluation"""
        if simple:
            # Very basic evaluation for beginners
            return random.randint(-100, 100)
        
        # Basic material evaluation
        score = 0
        
        # Capture moves are good
        if self.board.is_capture(move):
            captured_piece = self.board.piece_at(move.to_square)
            if captured_piece:
                piece_values = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, 
                              chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 0}
                score += piece_values.get(captured_piece.piece_type, 0) * 100
        
        # Check moves are good
        if self.board.gives_check(move):
            score += 50
        
        # Center control
        if move.to_square in [chess.E4, chess.D4, chess.E5, chess.D5]:
            score += 10
        
        # Add randomness based on skill level
        randomness = (20 - self.skill_level) * 10
        score += random.randint(-randomness, randomness)
        
        return score
    
    def _evaluate_move_advanced(self, move: chess.Move) -> int:
        """Advanced move evaluation"""
        score = self._evaluate_move(move, False)
        
        # Add more sophisticated evaluation
        board_copy = self.board.copy()
        board_copy.push(move)
        
        # King safety
        if board_copy.is_check():
            score -= 20
        
        # Piece development
        if len(self.board.move_stack) < 10:
            if move.from_square in [chess.B1, chess.G1, chess.C1, chess.F1]:
                score += 15
        
        # Pawn structure
        if move.piece_type == chess.PAWN:
            if chess.rank_index(move.to_square.rank) > chess.rank_index(move.from_square.rank):
                score += 10
        
        # Add some randomness
        randomness = (20 - self.skill_level) * 5
        score += random.randint(-randomness, randomness)
        
        return score
    
    def _evaluate_move_expert(self, move: chess.Move) -> int:
        """Expert move evaluation"""
        score = self._evaluate_move_advanced(move)
        
        board_copy = self.board.copy()
        board_copy.push(move)
        
        # Tactical patterns
        if board_copy.is_attacked_by(board_copy.turn, board_copy.king(board_copy.turn)):
            score += 30
        
        # Forks, pins, skewers (simplified)
        if self._is_tactical_move(move):
            score += 40
        
        # Endgame considerations
        if self._is_endgame():
            if self._is_endgame_move(move):
                score += 25
        
        # Minimal randomness for expert level
        randomness = max(1, (20 - self.skill_level))
        score += random.randint(-randomness, randomness)
        
        return score
    
    def _is_tactical_move(self, move: chess.Move) -> bool:
        """Check if move creates tactical opportunities"""
        # Simplified tactical detection
        return (self.board.is_capture(move) or 
                self.board.gives_check(move) or
                self.board.is_attacked_by(not self.board.turn, move.to_square))
    
    def _is_endgame(self) -> bool:
        """Check if we're in endgame"""
        return len(self.board.piece_set()) < 10
    
    def _is_endgame_move(self, move: chess.Move) -> bool:
        """Check if move is good for endgame"""
        # King activity in endgame
        return (move.piece_type == chess.KING and 
                chess.rank_index(move.to_square.rank) >= 6)
    
    def evaluate_position(self, fen: str, depth: int = 10) -> int:
        """Evaluate position"""
        try:
            board = chess.Board(fen)
            score = 0
            
            # Material count
            piece_values = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, 
                          chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 0}
            
            for piece in board.piece_map().values():
                value = piece_values.get(piece.piece_type, 0)
                if piece.color == chess.WHITE:
                    score += value * 100
                else:
                    score -= value * 100
            
            # Positional factors
            score += self._evaluate_positional_factors(board)
            
            return score
            
        except Exception:
            return 0
    
    def _evaluate_positional_factors(self, board: chess.Board) -> int:
        """Evaluate positional factors"""
        score = 0
        
        # Center control
        center_squares = [chess.E4, chess.D4, chess.E5, chess.D5]
        for square in center_squares:
            piece = board.piece_at(square)
            if piece:
                if piece.color == chess.WHITE:
                    score += 10
                else:
                    score -= 10
        
        # King safety (simplified)
        if board.is_check():
            if board.turn == chess.WHITE:
                score -= 50
            else:
                score += 50
        
        return score
