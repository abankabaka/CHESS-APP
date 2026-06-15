# Realistic Chess Bot System with Stockfish

## Overview

This document describes the comprehensive realistic chess bot system built using Stockfish UCI protocol. The system provides human-like AI opponents with realistic behavior based on Elo ratings from 400 to 3000.

## Architecture

### Core Components

```
Board Position
→ Stockfish Analysis
→ Candidate Moves
→ Rating-Based Filtering
→ Personality Modifier
→ Mistake Injection
→ Final Move
```

### Service Layers

1. **Stockfish Wrapper** (`stockfish_wrapper.py`)
   - UCI protocol communication
   - Engine configuration and control
   - MultiPV candidate move analysis

2. **Rating Simulation** (`rating_simulation.py`)
   - Elo-based behavior profiles
   - Tactical blindness system
   - Human-like blunder simulation
   - Personality modifiers

3. **Bot Manager** (`chess_bot_manager.py`)
   - Main orchestration layer
   - Move selection logic
   - Game state management
   - Adaptive difficulty

4. **AI Game Service** (`ai_game_service.py`)
   - Django integration layer
   - API endpoints
   - Bot instance management

## Features

### Realistic Behavior Characteristics

#### Rating-Based Profiles (400-3000 Elo)

- **400 Elo (Beginner)**: 40% blunder rate, poor tactical vision
- **800 Elo (Novice)**: 30% blunder rate, basic tactical awareness
- **1200 Elo (Intermediate)**: 15% blunder rate, decent positional play
- **1800 Elo (Advanced)**: 4% blunder rate, strong tactical vision
- **2400 Elo (Expert)**: 1.5% blunder rate, excellent endgame technique
- **3000 Elo (Master)**: 0.5% blunder rate, world-class play

#### Personality System

- **Aggressive**: Sacrifices material for attacks, ignores king safety
- **Defensive**: Values material highly, prioritizes king safety
- **Tactical**: Excels at complex tactics, calculation
- **Positional**: Focuses on long-term advantages, pawn structure
- **Gambit**: Willing to sacrifice material for initiative
- **Beginner**: Overvalues material, neglects development
- **Unpredictable**: Makes unexpected moves, high creativity

#### Human-Like Mistakes

- **Tactical Blindness**: Misses forks, pins, skewers based on rating
- **Material Errors**: Hangs pieces, makes poor trades
- **Time Pressure**: Makes more mistakes under time pressure
- **Endgame Errors**: Fails simple endgames at lower ratings
- **King Safety Issues**: Neglects king safety appropriately

### Advanced Features

#### Anti-Engine Behavior
- Prevents perfect engine-like play
- Adds controlled randomness
- Simulates human inconsistency

#### Adaptive Difficulty
- Tracks consecutive mistakes
- Adjusts mistake rates dynamically
- Maintains appropriate challenge level

#### Resignation & Draw Logic
- Rating-based resignation thresholds
- Position evaluation for draw offers
- Time pressure considerations

## Installation

### Prerequisites

```bash
# Install Stockfish engine
# Windows: Download from https://stockfishchess.org/download/
# Linux: sudo apt-get install stockfish
# macOS: brew install stockfish
```

### Python Dependencies

```bash
pip install django>=4.2
pip install chess>=1.999
pip install stockfish>=3.28.0
pip install python-chess>=1.999
```

### Configuration

1. Ensure Stockfish is in system PATH
2. Update `stockfish_path` in `ai_game_service.py` if needed
3. Run Django migrations
4. Restart Django server

## Usage

### Creating AI Games

```python
# Create game with specific Elo rating
GET /new/?mode=vs_ai&difficulty=1200

# Available Elo levels: 400, 800, 1200, 1800, 2400, 3000
```

### Getting AI Moves

```javascript
// Frontend JavaScript
fetch(`/ai-move/${game_id}/`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
        time_remaining: 300.0,
        time_increment: 0.0,
        personality: 'aggressive'
    })
})
.then(response => response.json())
.then(data => {
    console.log('AI Move:', data.move);
    console.log('Confidence:', data.confidence);
    console.log('Is Blunder:', data.is_blunder);
});
```

### API Endpoints

- `GET /bots/` - Get available bot configurations
- `GET /personalities/?elo=1200` - Get available personalities
- `POST /ai-move/<game_id>/` - Get AI move for position

## Bot Behavior Examples

### 400 Elo Beginner Bot
- **Tactical Vision**: 10% - Misses most tactics
- **Blunder Rate**: 40% - Frequent serious mistakes
- **Endgame**: 5% technique - Can't win simple endgames
- **Personality**: Beginner - Overvalues material

### 1200 Elo Intermediate Bot
- **Tactical Vision**: 50% - Sees basic tactics
- **Blunder Rate**: 10% - Occasional serious mistakes
- **Endgame**: 30% technique - Can win simple endgames
- **Personality**: Positional - Balanced play

### 2400 Elo Expert Bot
- **Tactical Vision**: 93% - Sees complex tactics
- **Blunder Rate**: 1.5% - Rare serious mistakes
- **Endgame**: 85% technique - Excellent endgame play
- **Personality**: Tactical - Excels at complex positions

### 3000 Elo Master Bot
- **Tactical Vision**: 98% - Near-perfect tactical vision
- **Blunder Rate**: 0.5% - Very rare mistakes
- **Endgame**: 95% technique - World-class endgame play
- **Personality**: Unpredictable - Creative and varied play

## Technical Implementation

### Rating Profile System

```python
@dataclass
class RatingProfile:
    elo: int
    tactical_vision: float      # 0-1, ability to see tactics
    positional_understanding: float  # 0-1, positional play strength
    endgame_technique: float    # 0-1, endgame skill
    opening_knowledge: float    # 0-1, opening preparation
    calculation_depth: int      # Maximum calculation depth
    blunder_rate: float         # Probability of serious mistakes
    mistake_rate: float         # Probability of minor mistakes
    time_pressure: float        # How affected by time pressure
    consistency: float          # How consistent the play is
    creativity: float           # How creative/unusual the moves are
```

### Move Selection Algorithm

1. **Stockfish Analysis**: Get top 3-5 candidate moves
2. **Personality Modification**: Adjust scores based on personality
3. **Rating-Based Filtering**: Apply tactical blindness
4. **Probabilistic Selection**: Choose move based on rating
5. **Mistake Injection**: Add human-like errors
6. **Time Simulation**: Simulate realistic thinking time

### Tactical Blindness Patterns

```python
tactical_patterns = {
    'fork': {'difficulty': 0.7, 'rating_threshold': 1200},
    'pin': {'difficulty': 0.6, 'rating_threshold': 1000},
    'skewer': {'difficulty': 0.8, 'rating_threshold': 1400},
    'discovered_attack': {'difficulty': 0.9, 'rating_threshold': 1600},
    'removal_of_guard': {'difficulty': 0.85, 'rating_threshold': 1500},
    'zwischenzug': {'difficulty': 0.95, 'rating_threshold': 1800},
    'mate_threat': {'difficulty': 0.5, 'rating_threshold': 800},
    'double_check': {'difficulty': 0.9, 'rating_threshold': 1700}
}
```

## Performance Considerations

### Memory Management
- Bot instance caching (max 10 instances)
- Automatic cleanup of inactive bots
- Efficient Stockfish process management

### CPU Usage
- Configurable search depth based on rating
- Time limits for analysis
- Parallel move evaluation

### Scalability
- Singleton AI service pattern
- Lazy bot initialization
- Resource pooling

## Testing

### Unit Tests
```python
# Test rating profile generation
def test_rating_profile_400():
    profile = rating_manager.get_profile(400)
    assert profile.blunder_rate > 0.3
    assert profile.tactical_vision < 0.2

# Test move selection
def test_move_selection():
    bot = ChessBotManager()
    bot.configure_bot(1200, BotPersonality.POSITIONAL)
    # Test move selection logic
```

### Integration Tests
- Test full game flow
- Verify API endpoints
- Test bot behavior consistency

## Troubleshooting

### Common Issues

1. **Stockfish Not Found**
   - Ensure Stockfish is installed and in PATH
   - Update `stockfish_path` configuration

2. **Bot Initialization Failed**
   - Check Stockfish executable permissions
   - Verify system resources

3. **Invalid AI Move Generated**
   - Check FEN string validity
   - Verify legal move generation

4. **Performance Issues**
   - Reduce search depth for lower-rated bots
   - Implement time limits

### Debug Mode

```python
# Enable debug logging
import logging
logging.basicConfig(level=logging.DEBUG)
```

## Future Enhancements

### Planned Features
- Learning from player games
- Dynamic personality adaptation
- Opening book integration
- Endgame tablebase support
- Multi-threaded analysis
- Cloud-based Stockfish

### Performance Optimizations
- GPU acceleration
- Distributed computing
- Move caching
- Position evaluation caching

## Contributing

### Adding New Personalities
1. Update `BotPersonality` enum
2. Add personality modifiers in `PersonalitySystem`
3. Update bot configurations
4. Add tests

### Adding New Rating Levels
1. Update rating profiles in `RatingProfileManager`
2. Add sample bot configurations
3. Update lobby template
4. Test behavior

## License

This chess bot system is part of the KIU Chess application and follows the same licensing terms.
