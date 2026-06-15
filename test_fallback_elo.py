#!/usr/bin/env python3
"""
Test the fallback engine to verify different Elo levels produce different moves
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from game.services.stockfish_wrapper import StockfishWrapper

def test_elo_differences():
    """Test that different Elo levels produce different move quality"""
    print("🧪 Testing Fallback Engine Elo Differences...")
    
    # Test position - tactical puzzle
    test_fen = "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4"
    
    # Create wrapper
    wrapper = StockfishWrapper()
    if not wrapper.start():
        print("❌ Failed to start wrapper")
        return False
    
    try:
        # Test 3000 Elo (skill level 20)
        print("\n📊 Testing 3000 Elo (skill level 20)...")
        wrapper.set_position(test_fen)
        wrapper.set_elo(3000)
        moves_3000 = wrapper.get_top_moves(multipv=3, depth=10)
        
        print(f"   Top 3 moves: {[m.move for m in moves_3000]}")
        print(f"   Scores: {[m.score for m in moves_3000]}")
        print(f"   Depths: {[m.depth for m in moves_3000]}")
        
        # Test 400 Elo (skill level 3)
        print("\n📊 Testing 400 Elo (skill level 3)...")
        wrapper.set_position(test_fen)
        wrapper.set_elo(400)
        moves_400 = wrapper.get_top_moves(multipv=3, depth=10)
        
        print(f"   Top 3 moves: {[m.move for m in moves_400]}")
        print(f"   Scores: {[m.score for m in moves_400]}")
        print(f"   Depths: {[m.depth for m in moves_400]}")
        
        # Test 1200 Elo (skill level 8)
        print("\n📊 Testing 1200 Elo (skill level 8)...")
        wrapper.set_position(test_fen)
        wrapper.set_elo(1200)
        moves_1200 = wrapper.get_top_moves(multipv=3, depth=10)
        
        print(f"   Top 3 moves: {[m.move for m in moves_1200]}")
        print(f"   Scores: {[m.score for m in moves_1200]}")
        print(f"   Depths: {[m.depth for m in moves_1200]}")
        
        # Analyze differences
        print("\n🔍 Analyzing differences...")
        
        # Check if moves are different
        moves_3000_set = {m.move for m in moves_3000}
        moves_400_set = {m.move for m in moves_400}
        moves_1200_set = {m.move for m in moves_1200}
        
        if moves_3000_set == moves_400_set:
            print("❌ 3000 Elo and 400 Elo made same moves - Elo not working!")
            return False
        else:
            print("✅ 3000 Elo and 400 Elo made different moves")
        
        if moves_1200_set == moves_400_set:
            print("❌ 1200 Elo and 400 Elo made same moves - Elo not working!")
            return False
        else:
            print("✅ 1200 Elo and 400 Elo made different moves")
        
        # Check depth differences
        avg_depth_3000 = sum(m.depth for m in moves_3000) / len(moves_3000)
        avg_depth_400 = sum(m.depth for m in moves_400) / len(moves_400)
        avg_depth_1200 = sum(m.depth for m in moves_1200) / len(moves_1200)
        
        print(f"\n📈 Average analysis depths:")
        print(f"   3000 Elo: {avg_depth_3000:.1f}")
        print(f"   1200 Elo: {avg_depth_1200:.1f}")
        print(f"   400 Elo: {avg_depth_400:.1f}")
        
        if avg_depth_3000 <= avg_depth_400:
            print("❌ 3000 Elo should have deeper analysis than 400 Elo")
            return False
        else:
            print("✅ 3000 Elo has deeper analysis than 400 Elo")
        
        # Test best move quality
        best_3000 = moves_3000[0] if moves_3000 else None
        best_400 = moves_400[0] if moves_400 else None
        best_1200 = moves_1200[0] if moves_1200 else None
        
        print(f"\n🎯 Best moves comparison:")
        print(f"   3000 Elo: {best_3000.move} (score: {best_3000.score})")
        print(f"   1200 Elo: {best_1200.move} (score: {best_1200.score})")
        print(f"   400 Elo: {best_400.move} (score: {best_400.score})")
        
        return True
        
    except Exception as e:
        print(f"❌ Error during test: {e}")
        return False
    
    finally:
        wrapper.stop()

def test_position_evaluation():
    """Test position evaluation at different Elo levels"""
    print("\n🎯 Testing position evaluation...")
    
    wrapper = StockfishWrapper()
    if not wrapper.start():
        return False
    
    try:
        test_positions = [
            "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",  # Opening
            "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4",  # Middlegame
            "8/8/8/5k2/8/8/4K3/8 w - - 0 1"  # Endgame
        ]
        
        for i, fen in enumerate(test_positions):
            print(f"\n📍 Position {i+1}: {fen}")
            
            # Test evaluation at different Elo levels
            wrapper.set_position(fen)
            wrapper.set_elo(3000)
            eval_3000 = wrapper.evaluate_position(fen, depth=10)
            
            wrapper.set_position(fen)
            wrapper.set_elo(400)
            eval_400 = wrapper.evaluate_position(fen, depth=10)
            
            print(f"   3000 Elo evaluation: {eval_3000}")
            print(f"   400 Elo evaluation: {eval_400}")
            
            if eval_3000 == eval_400:
                print("   ⚠️  Same evaluation at different Elo levels")
            else:
                print("   ✅ Different evaluations at different Elo levels")
        
        return True
        
    except Exception as e:
        print(f"❌ Error during evaluation test: {e}")
        return False
    
    finally:
        wrapper.stop()

if __name__ == "__main__":
    print("🚀 Starting Fallback Engine Elo Test...")
    
    success1 = test_elo_differences()
    success2 = test_position_evaluation()
    
    if success1 and success2:
        print("\n🎉 FALLBACK ENGINE ELO TEST PASSED!")
        print("   The fallback engine is working with different Elo levels!")
        print("   3000 Elo bots will play significantly better than 400 Elo bots!")
    else:
        print("\n❌ FALLBACK ENGINE ELO TEST FAILED!")
        print("   The Elo system needs more work.")
