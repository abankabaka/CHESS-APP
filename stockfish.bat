@echo off
echo Stockfish not found. Please install Stockfish from https://stockfishchess.org/download/
echo For now, using fallback chess engine...
python -c "
import chess
import random

# Simple fallback chess engine
board = chess.Board()
legal_moves = list(board.legal_moves)
if legal_moves:
    move = random.choice(legal_moves)
    print(f'bestmove {move.uci()}')
else:
    print('bestmove 0000')
"
