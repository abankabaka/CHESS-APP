"""
Stockfish Wrapper Service for Realistic Chess Bot System
Provides UCI protocol communication with Stockfish engine
"""

import subprocess
import threading
import time
import re
import random
from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass
from enum import Enum
from .fallback_engine import FallbackChessEngine


class EngineState(Enum):
    UNINITIALIZED = "uninitialized"
    READY = "ready"
    THINKING = "thinking"
    ERROR = "error"


@dataclass
class EngineInfo:
    name: str
    author: str
    depth: int = 0
    nodes: int = 0
    time_ms: int = 0
    nps: int = 0


@dataclass
class CandidateMove:
    move: str
    score: int
    depth: int
    nodes: int
    time_ms: int
    pv: List[str]


class StockfishWrapper:
    """
    Stockfish UCI wrapper for realistic chess bot behavior
    """
    
    def __init__(self, stockfish_path: str = "stockfish", hash_size: int = 256):
        self.stockfish_path = stockfish_path
        self.hash_size = hash_size
        self.process = None
        self.state = EngineState.UNINITIALIZED
        self.engine_info = EngineInfo("Unknown", "Unknown")
        self._lock = threading.Lock()
        self._position = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
        self._is_ready = False
        self.fallback_engine = FallbackChessEngine()
        self.use_fallback = False
        
    def start(self) -> bool:
        """Start Stockfish engine"""
        try:
            self.process = subprocess.Popen(
                [self.stockfish_path],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                bufsize=0
            )
            
            # Wait for engine to start
            time.sleep(0.1)
            
            # Send UCI command
            self._send_command("uci")
            
            # Wait for uciok response
            response = self._read_until("uciok", timeout=5.0)
            if not response:
                self.state = EngineState.ERROR
                return False
                
            # Parse engine info
            for line in response:
                if line.startswith("id name"):
                    self.engine_info.name = line.split("id name ")[1]
                elif line.startswith("id author"):
                    self.engine_info.author = line.split("id author ")[1]
            
            # Set options
            self._send_command(f"setoption name Hash value {self.hash_size}")
            self._send_command("setoption name Ponder value false")
            self._send_command("setoption name Threads value 1")
            
            # Send isready to confirm engine is ready
            self._send_command("isready")
            ready_response = self._read_until("readyok", timeout=3.0)
            
            if ready_response and "readyok" in ready_response:
                self.state = EngineState.READY
                self._is_ready = True
                return True
            else:
                self.state = EngineState.ERROR
                return False
                
        except Exception as e:
            print(f"Stockfish failed to start: {e}")
            print("Using fallback chess engine...")
            self.use_fallback = True
            self.state = EngineState.READY
            self._is_ready = True
            self.engine_info = EngineInfo("Fallback Engine", "Python Chess")
            return True
    
    def stop(self):
        """Stop Stockfish engine"""
        if self.process and self.process.poll() is None:
            self._send_command("quit")
            self.process.terminate()
            self.process.wait()
        self.state = EngineState.UNINITIALIZED
    
    def _send_command(self, command: str):
        """Send command to Stockfish"""
        if self.process and self.process.poll() is None:
            try:
                self.process.stdin.write(command + "\n")
                self.process.stdin.flush()
            except Exception:
                pass
    
    def _read_line(self, timeout: float = 1.0) -> Optional[str]:
        """Read single line from Stockfish"""
        if self.process and self.process.poll() is None:
            try:
                line = self.process.stdout.readline()
                if line:
                    return line.strip()
            except Exception:
                pass
        return None
    
    def _read_until(self, target: str, timeout: float = 5.0) -> List[str]:
        """Read lines until target string is found"""
        lines = []
        start_time = time.time()
        
        while time.time() - start_time < timeout:
            line = self._read_line(0.1)
            if line:
                lines.append(line)
                if target in line:
                    break
            time.sleep(0.01)
        
        return lines
    
    def set_position(self, fen: str = None, moves: List[str] = None):
        """Set board position"""
        with self._lock:
            if fen:
                self._position = fen
                if self.use_fallback:
                    self.fallback_engine.set_position(fen)
                else:
                    self._send_command(f"position fen {fen}")
            elif moves:
                if self.use_fallback:
                    self.fallback_engine.set_position("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")
                else:
                    self._send_command(f"position startpos moves {' '.join(moves)}")
            else:
                if self.use_fallback:
                    self.fallback_engine.set_position("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")
                else:
                    self._send_command("position startpos")
    
    def set_elo(self, elo: int):
        """Set engine ELO rating"""
        # Ensure engine is ready
        if self.state != EngineState.READY:
            return False
        
        # Use fallback engine if Stockfish failed
        if self.use_fallback:
            skill_level = min(20, max(1, int(elo / 150)))
            self.fallback_engine.set_skill_level(skill_level)
            print(f"Fallback engine set to skill level {skill_level} (Elo {elo})")
            return True
        
        # Try Stockfish UCI options
        try:
            # Get available UCI options to check if UCI_Elo is supported
            self._send_command("uci")
            uci_response = self._read_until("uciok", timeout=3.0)
            
            # Check if UCI_Elo option is available
            has_uci_elo = any("UCI_Elo" in line for line in uci_response) if uci_response else False
            has_uci_limitstrength = any("UCI_LimitStrength" in line for line in uci_response) if uci_response else False
            
            if has_uci_limitstrength:
                self._send_command("setoption name UCI_LimitStrength value true")
            else:
                # Fallback to Skill Level if UCI_LimitStrength not available
                skill_level = min(20, max(0, int(elo / 150)))
                self._send_command(f"setoption name Skill Level value {skill_level}")
                return True
            
            if has_uci_elo:
                self._send_command(f"setoption name UCI_Elo value {elo}")
            else:
                # Fallback to Skill Level if UCI_Elo not available
                skill_level = min(20, max(0, int(elo / 150)))
                self._send_command(f"setoption name Skill Level value {skill_level}")
            
            return True
            
        except Exception as e:
            print(f"Stockfish UCI options failed: {e}")
            print("Switching to fallback engine...")
            self.use_fallback = True
            skill_level = min(20, max(1, int(elo / 150)))
            self.fallback_engine.set_skill_level(skill_level)
            return True
    
    def set_skill_level(self, level: int):
        """Set engine skill level (0-20)"""
        self._send_command(f"setoption name Skill Level value {level}")
    
    def set_depth(self, depth: int):
        """Set search depth limit"""
        self._send_command(f"setoption name Depth value {depth}")
    
    def set_time_control(self, time_ms: int):
        """Set time limit for search in milliseconds"""
        self._send_command(f"setoption name Movetime value {time_ms}")
    
    def get_top_moves(self, multipv: int = 5, depth: int = None, time_ms: int = None) -> List[CandidateMove]:
        """Get top candidate moves with analysis"""
        with self._lock:
            if self.state != EngineState.READY:
                return []
            
            # Use fallback engine if Stockfish failed
            if self.use_fallback:
                fallback_moves = self.fallback_engine.get_top_moves(multipv, depth or 10)
                candidate_moves = []
                for fm in fallback_moves:
                    candidate_moves.append(CandidateMove(
                        move=fm.move,
                        score=fm.score,
                        depth=fm.depth,
                        nodes=fm.nodes,
                        time_ms=fm.time_ms,
                        pv=fm.pv or []
                    ))
                return candidate_moves
            
            # Enable MultiPV mode
            self._send_command(f"setoption name MultiPV value {multipv}")
            
            # Start analysis
            command = "go"
            if depth:
                command += f" depth {depth}"
            elif time_ms:
                command += f" movetime {time_ms}"
            else:
                command += " infinite"
            
            self._send_command(command)
            self.state = EngineState.THINKING
            
            # Collect analysis
            lines = []
            while True:
                line = self._read_line(0.1)
                if line:
                    lines.append(line)
                    if line.startswith("bestmove"):
                        break
                time.sleep(0.01)
            
            self.state = EngineState.READY
            
            # Parse candidate moves
            candidates = []
            info_lines = [line for line in lines if line.startswith("info")]
            
            for line in info_lines:
                if "multipv" in line and "score cp" in line:
                    candidate = self._parse_info_line(line)
                    if candidate:
                        candidates.append(candidate)
            
            # Sort by score
            candidates.sort(key=lambda x: x.score, reverse=True)
            return candidates[:multipv]
    
    def _parse_info_line(self, line: str) -> Optional[CandidateMove]:
        """Parse info line from Stockfish"""
        try:
            parts = line.split()
            move = None
            score = 0
            depth = 0
            nodes = 0
            time_ms = 0
            pv = []
            
            i = 0
            while i < len(parts):
                if parts[i] == "multipv" and i + 1 < len(parts):
                    multipv = int(parts[i + 1])
                elif parts[i] == "depth" and i + 1 < len(parts):
                    depth = int(parts[i + 1])
                elif parts[i] == "score" and i + 2 < len(parts):
                    if parts[i + 1] == "cp":
                        score = int(parts[i + 2])
                    elif parts[i + 1] == "mate":
                        score = 100000 if int(parts[i + 2]) > 0 else -100000
                elif parts[i] == "nodes" and i + 1 < len(parts):
                    nodes = int(parts[i + 1])
                elif parts[i] == "time" and i + 1 < len(parts):
                    time_ms = int(parts[i + 1])
                elif parts[i] == "pv" and i + 1 < len(parts):
                    pv = parts[i + 1:]
                    if pv:
                        move = pv[0]
                i += 1
            
            if move:
                return CandidateMove(move, score, depth, nodes, time_ms, pv)
            return None
            
        except Exception:
            return None
    
    def evaluate_position(self, fen: str, depth: int = 15) -> int:
        """Get position evaluation"""
        self.set_position(fen)
        candidates = self.get_top_moves(multipv=1, depth=depth)
        return candidates[0].score if candidates else 0
    
    def is_ready(self) -> bool:
        """Check if engine is ready"""
        self._send_command("isready")
        response = self._read_until("readyok", timeout=2.0)
        return response and "readyok" in response
    
    def get_engine_info(self) -> EngineInfo:
        """Get current engine information"""
        return self.engine_info
