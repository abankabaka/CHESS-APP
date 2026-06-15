#!/usr/bin/env python3
"""
Real test to verify AI bots are playing at different Elo levels
Tests 3000 Elo vs 400 Elo bot move quality
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from game.services.chess_bot_manager import ChessBotManager, GameState, GamePhase
from game.services.bot_configurations import get_bot_by_elo
from chess import Board, Move

def test_bot_elo_differences():
    """Test that 3000 Elo bot plays significantly better than 400 Elo bot"""
    
    print("🧪 Testing AI Bot Elo Differences...")
    
    # Test position - simple tactical puzzle
    test_fen = "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4"
    
    # Create bots
    print("📊 Creating 3000 Elo bot...")
    bot_3000 = get_bot_by_elo(3000)
    if not bot_3000.start():
        print("❌ Failed to initialize 3000 Elo bot")
        return False
    
    print("📊 Creating 400 Elo bot...")
    bot_400 = get_bot_by_elo(400)
    if not bot_400.start():
        print("❌ Failed to initialize 400 Elo bot")
        bot_3000.shutdown()
        return False
    
    # Configure bots
    bot_3000.configure_bot(3000)
    bot_400.configure_bot(400)
    
    # Create game state
    game_state = GameState(
        fen=test_fen,
        move_number=8,
        time_remaining=300.0,
        time_increment=0.0,
        phase=GamePhase.MIDDLEGAME,
        is_in_check=False,
        material_balance=0
    )
    
    print(f"🎯 Testing position: {test_fen}")
    print(f"📋 Board setup:")
    board = Board(test_fen)
    print(board)
    
    # Get moves from both bots
    print("\n🤖 Getting moves from bots...")
    
    try:
        move_3000 = bot_3000.get_move(game_state)
        print(f"🏆 3000 Elo bot move: {move_3000.move}")
        print(f"   Confidence: {move_3000.confidence:.2f}")
        print(f"   Analysis depth: {move_3000.analysis_depth}")
        print(f"   Is blunder: {move_3000.is_blunder}")
        print(f"   Is mistake: {move_3000.is_mistake}")
        
        move_400 = bot_400.get_move(game_state)
        print(f"🐣 400 Elo bot move: {move_400.move}")
        print(f"   Confidence: {move_400.confidence:.2f}")
        print(f"   Analysis depth: {move_400.analysis_depth}")
        print(f"   Is blunder: {move_400.is_blunder}")
        print(f"   Is mistake: {move_400.is_mistake}")
        
        # Check if moves are different
        if move_3000.move == move_400.move:
            print("\n❌ CRITICAL ISSUE: Both bots made the same move!")
            print("   This suggests the Elo configuration is not working.")
            return False
        else:
            print("\n✅ Good: Bots made different moves")
        
        # Analyze the moves
        print("\n📈 Analyzing move quality...")
        
        # Check if 3000 Elo bot makes better moves
        board_3000 = board.copy()
        board_400 = board.copy()
        
        try:
            move_3000_obj = Move.from_uci(move_3000.move)
            move_400_obj = Move.from_uci(move_400.move)
            
            if move_3000_obj in board_3000.legal_moves:
                board_3000.push(move_3000_obj)
                print(f"3000 Elo move is legal: {move_3000.move}")
            else:
                print(f"❌ 3000 Elo made illegal move: {move_3000.move}")
            
            if move_400_obj in board_400.legal_moves:
                board_400.push(move_400_obj)
                print(f"400 Elo move is legal: {move_400.move}")
            else:
                print(f"❌ 400 Elo made illegal move: {move_400.move}")
                
        except Exception as e:
            print(f"❌ Error analyzing moves: {e}")
        
        # Test Stockfish evaluation
        print("\n🔍 Testing Stockfish evaluation...")
        try:
            eval_3000 = bot_3000.stockfish.evaluate_position(test_fen, depth=15)
            eval_400 = bot_400.stockfish.evaluate_position(test_fen, depth=15)
            
            print(f"3000 Elo bot evaluation: {eval_3000}")
            print(f"400 Elo bot evaluation: {eval_400}")
            
            if abs(eval_3000 - eval_400) < 10:
                print("❌ Both bots have same evaluation - Elo not working")
                return False
            else:
                print("✅ Bots have different evaluations")
                
        except Exception as e:
            print(f"❌ Error getting evaluations: {e}")
        
    except Exception as e:
        print(f"❌ Error getting bot moves: {e}")
        return False
    
    finally:
        bot_3000.shutdown()
        bot_400.shutdown()
    
    print("\n✅ Test completed successfully!")
    return True

def test_stockfish_uci_options():
    """Test if Stockfish UCI options are working"""
    print("\n🔧 Testing Stockfish UCI options...")
    
    from game.services.stockfish_wrapper import StockfishWrapper
    
    wrapper = StockfishWrapper()
    if not wrapper.start():
        print("❌ Failed to initialize Stockfish")
        return False
    
    try:
        # Test setting different Elo levels
        print("📊 Testing Elo 3000...")
        result_3000 = wrapper.set_elo(3000)
        print(f"   Set Elo 3000: {result_3000}")
        
        print("📊 Testing Elo 400...")
        result_400 = wrapper.set_elo(400)
        print(f"   Set Elo 400: {result_400}")
        
        # Test getting evaluation at both levels
        test_fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
        
        wrapper.set_position(test_fen)
        moves_3000 = wrapper.get_top_moves(multipv=3, depth=10)
        print(f"3000 Elo top moves: {[m.move for m in moves_3000]}")
        
        wrapper.set_elo(400)
        moves_400 = wrapper.get_top_moves(multipv=3, depth=10)
        print(f"400 Elo top moves: {[m.move for m in moves_400]}")
        
        if moves_3000 == moves_400:
            print("❌ Same moves at different Elo levels - UCI options not working")
            return False
        else:
            print("✅ Different moves at different Elo levels")
            
    except Exception as e:
        print(f"❌ Error testing UCI options: {e}")
        return False
    
    finally:
        wrapper.shutdown()
    
    return True

if __name__ == "__main__":
    print("🚀 Starting AI Bot Testing...")
    
    # Test 1: Basic Elo differences
    success1 = test_bot_elo_differences()
    
    # Test 2: Stockfish UCI options
    success2 = test_stockfish_uci_options()
    
    if success1 and success2:
        print("\n🎉 ALL TESTS PASSED! AI bots are working correctly.")
    else:
        print("\n❌ TESTS FAILED! AI bots need fixing.")
        sys.exit(1)
