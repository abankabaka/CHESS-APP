#!/usr/bin/env python3
"""
Simple test using python-chess Stockfish integration to verify the concept works
"""

import chess
import chess.engine

def test_chess_engine():
    """Test using python-chess Stockfish engine"""
    print("🧪 Testing python-chess Stockfish integration...")
    
    try:
        # Try to create Stockfish engine
        engine = chess.engine.SimpleEngine.popen_uci("stockfish")
        
        # Test position
        board = chess.Board("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")
        
        # Get best move at different skill levels
        print("📊 Testing 3000 Elo equivalent (no limit)...")
        result = engine.play(board, chess.engine.Limit(time=1.0))
        print(f"   Best move: {result.move}")
        
        print("📊 Testing 400 Elo equivalent (limited depth)...")
        result = engine.play(board, chess.engine.Limit(depth=1))
        print(f"   Limited move: {result.move}")
        
        # Get evaluation
        info = engine.analyse(board, chess.engine.Limit(time=0.5))
        print(f"   Evaluation: {info['score']}")
        
        engine.quit()
        print("✅ Stockfish engine test successful!")
        return True
        
    except Exception as e:
        print(f"❌ Stockfish engine test failed: {e}")
        return False

def test_different_positions():
    """Test different positions to see if engine makes different moves"""
    print("\n🎯 Testing different positions...")
    
    try:
        engine = chess.engine.SimpleEngine.popen_uci("stockfish")
        
        # Test position 1: Opening
        board1 = chess.Board("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")
        result1 = engine.play(board1, chess.engine.Limit(depth=10))
        print(f"   Opening position: {result1.move}")
        
        # Test position 2: Tactical puzzle
        board2 = chess.Board("r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4")
        result2 = engine.play(board2, chess.engine.Limit(depth=10))
        print(f"   Tactical position: {result2.move}")
        
        # Test position 3: Endgame
        board3 = chess.Board("8/8/8/5k2/8/8/4K3/8 w - - 0 1")
        result3 = engine.play(board3, chess.engine.Limit(depth=10))
        print(f"   Endgame position: {result3.move}")
        
        engine.quit()
        print("✅ Position tests successful!")
        return True
        
    except Exception as e:
        print(f"❌ Position tests failed: {e}")
        return False

if __name__ == "__main__":
    print("🚀 Starting Simple Stockfish Test...")
    
    success1 = test_chess_engine()
    success2 = test_different_positions()
    
    if success1 and success2:
        print("\n🎉 SIMPLE STOCKFISH TEST PASSED!")
        print("   The python-chess Stockfish integration works.")
        print("   We need to fix the Stockfish executable path in our wrapper.")
    else:
        print("\n❌ SIMPLE STOCKFISH TEST FAILED!")
        print("   Stockfish is not installed or not working.")
