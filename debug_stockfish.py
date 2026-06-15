#!/usr/bin/env python3
"""
Debug Stockfish UCI options to find why Elo setting is failing
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from game.services.stockfish_wrapper import StockfishWrapper

def debug_stockfish_uci():
    """Debug Stockfish UCI options and Elo setting"""
    print("🔧 Debugging Stockfish UCI options...")
    
    wrapper = StockfishWrapper()
    if not wrapper.start():
        print("❌ Failed to start Stockfish")
        return False
    
    try:
        # Get UCI options
        print("📋 Getting UCI options...")
        wrapper._send_command("uci")
        uci_response = wrapper._read_until("uciok", timeout=5.0)
        
        print("UCI Response:")
        for line in uci_response:
            print(f"   {line}")
        
        # Check for UCI_Elo and UCI_LimitStrength
        has_uci_elo = any("UCI_Elo" in line for line in uci_response) if uci_response else False
        has_uci_limitstrength = any("UCI_LimitStrength" in line for line in uci_response) if uci_response else False
        has_skill_level = any("Skill Level" in line for line in uci_response) if uci_response else False
        
        print(f"\n🔍 UCI Options Found:")
        print(f"   UCI_Elo: {has_uci_elo}")
        print(f"   UCI_LimitStrength: {has_uci_limitstrength}")
        print(f"   Skill Level: {has_skill_level}")
        
        # Test setting Elo
        print(f"\n📊 Testing Elo setting...")
        
        # Try setting UCI_LimitStrength first
        if has_uci_limitstrength:
            print("   Setting UCI_LimitStrength to true...")
            wrapper._send_command("setoption name UCI_LimitStrength value true")
            wrapper._read_line(timeout=1.0)
        
        # Try setting UCI_Elo
        if has_uci_elo:
            print("   Setting UCI_Elo to 3000...")
            wrapper._send_command("setoption name UCI_Elo value 3000")
            response = wrapper._read_line(timeout=1.0)
            print(f"   Response: {response}")
        else:
            print("   UCI_Elo not available, trying Skill Level...")
            if has_skill_level:
                wrapper._send_command("setoption name Skill Level value 20")
                response = wrapper._read_line(timeout=1.0)
                print(f"   Response: {response}")
        
        # Test getting moves
        print(f"\n🎯 Testing move generation...")
        wrapper.set_position("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")
        
        try:
            moves = wrapper.get_top_moves(multipv=3, depth=10)
            print(f"   Top 3 moves: {[m.move for m in moves]}")
            print(f"   Scores: {[m.score for m in moves]}")
            
            if moves:
                print("✅ Stockfish is generating moves")
            else:
                print("❌ No moves generated")
                
        except Exception as e:
            print(f"❌ Error getting moves: {e}")
        
        # Test different skill levels
        print(f"\n🔄 Testing different skill levels...")
        
        if has_skill_level:
            for level in [20, 10, 5, 1]:
                print(f"   Testing Skill Level {level}...")
                wrapper._send_command(f"setoption name Skill Level value {level}")
                wrapper._read_line(timeout=0.5)
                
                try:
                    moves = wrapper.get_top_moves(multipv=1, depth=5)
                    if moves:
                        print(f"      Move: {moves[0].move}, Score: {moves[0].score}")
                except Exception as e:
                    print(f"      Error: {e}")
        
    except Exception as e:
        print(f"❌ Error during debug: {e}")
        return False
    
    finally:
        wrapper.stop()
    
    return True

if __name__ == "__main__":
    debug_stockfish_uci()
