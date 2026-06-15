// Chess AI Engine - Minimax with Alpha-Beta Pruning
class ChessEngine {
    constructor(difficulty = 1200) {
        this.rating = difficulty;
        this.maxDepth = this.getDepthByRating(difficulty);
        this.botName = this.getBotName(difficulty);
        this.pieceValues = {
            'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9, 'k': 100,
            'P': 1, 'N': 3, 'B': 3, 'R': 5, 'Q': 9, 'K': 100
        };
        this.positionValues = {
            'p': [
                [0, 0, 0, 0, 0, 0],
                [5, 5, 5, 5, 5, 5],
                [1, 1, 2, 3, 3, 2, 1],
                [0.5, 0.5, 1, 2.5, 2.5, 1, 0.5, 0.5],
                [0, 0, 0, 2, 2, 0, 0],
                [0.5, -0.5, -1, 0, 0, -1, -0.5, 0.5],
                [0.5, 1, 1, -2, -2, 1, 1, 0.5],
                [0, 0, 0, 0, 0, 0, 0]
            ],
            'n': [
                [-5, -4, -3, -3, -3, -3, -4, -5],
                [-4, -2, 0, 0, 0, 0, -2, -4],
                [-3, 0, 1, 1.5, 1.5, 1, 0, -3],
                [-3, 0.5, 1.5, 2, 2, 1.5, 0.5, -3],
                [-3, 0, 1.5, 2, 2, 1.5, 0, -3],
                [-3, 0.5, 1, 1.5, 1.5, 1, 0.5, -3],
                [-4, -2, 0, 0.5, 0.5, 0, -2, -4],
                [-5, -4, -3, -3, -3, -3, -4, -5]
            ]
        };
    }

    getDepthByRating(rating) {
        // Map ratings to search depths (higher rating = deeper search)
        if (rating <= 600) return 1;      // 500-600: Beginner
        if (rating <= 800) return 2;      // 700-800: Novice  
        if (rating <= 1000) return 3;     // 900-1000: Intermediate
        if (rating <= 1200) return 4;     // 1100-1200: Advanced
        if (rating <= 1400) return 5;     // 1300-1400: Expert
        if (rating <= 1600) return 6;     // 1500-1600: Master
        if (rating <= 1800) return 7;     // 1700-1800: Grandmaster
        if (rating <= 2000) return 8;     // 1900-2000: International Master
        if (rating <= 2500) return 9;     // 2100-2500: Grandmaster
        return 10;                       // 2600-3000: World Champion
    }

    getBotName(rating) {
        const botNames = {
            500: ['Rookie Randy', 'Newbie Nate', 'Freshman Frank'],
            600: ['Casual Carl', 'Learning Lucy', 'Practice Paul'],
            700: ['Amateur Sam', 'Hobbyist Kate', 'Weekend Mike'],
            800: ['Novice Ben', 'Student Diana', 'Trainee Tom'],
            900: ['Intermediate Alex', 'Skilled Sarah', 'Competent Jack'],
            1000: ['Advanced Emma', 'Proficient Oscar', 'Capable Lisa'],
            1100: ['Expert Ryan', 'Sophisticated Maya', 'Skilled Kevin'],
            1200: ['Master Chloe', 'Veteran David', 'Elite Nina'],
            1300: ['Grandmaster Ethan', 'Champion Zoe', 'Mastermind Aaron'],
            1400: ['Superior Grace', 'Dominant Henry', 'Supreme Bella'],
            1500: ['Legendary Leo', 'Mythic Ava', 'Famous Charlie'],
            1600: ['Immortal Noah', 'Eternal Olivia', 'Timeless Daniel'],
            1700: ['Phenomenal Sophia', 'Extraordinary James', 'Remarkable Mia'],
            1800: ['Transcendent Lucas', 'Ultimate Emily', 'Supreme Oliver'],
            1900: ['Cosmic Ethan', 'Galactic Chloe', 'Universal Ben'],
            2000: ['Infinite Sophia', 'Boundless Alex', 'Limitless Maya'],
            2100: ['Omnipotent Ryan', 'Almighty Grace', 'Supreme Henry'],
            2200: ['Eternal Champion', 'Timeless Victor', 'Endless Winner'],
            2300: ['Legendary Master', 'Mythic Titan', 'Divine Player'],
            2400: ['Cosmic Overlord', 'Galactic Emperor', 'Universal King'],
            2500: ['Grandmaster Supreme', 'Elite Legend', 'Master of Masters'],
            2600: ['World Champion', 'Global Master', 'International Titan'],
            2700: ['Cosmic Legend', 'Galactic Hero', 'Universal Champion'],
            2800: ['Mythic God', 'Divine Master', 'Eternal Legend'],
            2900: ['Supreme Being', 'Ultimate Entity', 'Perfect Player'],
            3000: ['Chess God', 'Grandmaster of All', 'The Final Boss']
        };

        // Find closest rating in our bot names
        const ratings = Object.keys(botNames).map(Number).sort((a, b) => a - b);
        const closestRating = ratings.reduce((prev, curr) => 
            Math.abs(curr - rating) < Math.abs(prev - rating) ? curr : prev
        );
        
        const names = botNames[closestRating];
        return names[Math.floor(Math.random() * names.length)];
    }

    // Get best move for current position
    getBestMove(fen, color = 'b') {
        const game = new Chess(fen);
        const moves = game.moves({ verbose: true });
        
        if (moves.length === 0) return null;

        let bestMove = null;
        let bestValue = color === 'b' ? Infinity : -Infinity;

        for (const move of moves) {
            game.move(move);
            const value = this.minimax(game, this.maxDepth - 1, -Infinity, Infinity, color === 'w');
            game.undo();

            if (color === 'b') {
                if (value < bestValue) {
                    bestValue = value;
                    bestMove = move;
                }
            } else {
                if (value > bestValue) {
                    bestValue = value;
                    bestMove = move;
                }
            }
        }

        return bestMove;
    }

    // Minimax algorithm with alpha-beta pruning
    minimax(game, depth, alpha, beta, isMaximizing) {
        if (depth === 0) {
            return this.evaluatePosition(game);
        }

        const moves = game.moves({ verbose: true });
        
        if (moves.length === 0) {
            if (game.in_checkmate()) {
                return isMaximizing ? -1000 : 1000;
            }
            return 0; // Stalemate
        }

        if (isMaximizing) {
            let maxEval = -Infinity;
            for (const move of moves) {
                game.move(move);
                const evaluation = this.minimax(game, depth - 1, alpha, beta, false);
                game.undo();
                maxEval = Math.max(maxEval, evaluation);
                alpha = Math.max(alpha, evaluation);
                if (beta <= alpha) break;
            }
            return maxEval;
        } else {
            let minEval = Infinity;
            for (const move of moves) {
                game.move(move);
                const evaluation = this.minimax(game, depth - 1, alpha, beta, true);
                game.undo();
                minEval = Math.min(minEval, evaluation);
                beta = Math.min(beta, evaluation);
                if (beta <= alpha) break;
            }
            return minEval;
        }
    }

    // Position evaluation
    evaluatePosition(game) {
        let score = 0;
        const board = game.board();

        // Material evaluation
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece) {
                    const value = this.pieceValues[piece.type];
                    const positionValue = this.positionValues[piece.type][row][col];
                    const colorMultiplier = piece.color === 'w' ? 1 : -1;
                    score += value * colorMultiplier + positionValue * colorMultiplier * 0.1;
                }
            }
        }

        // Add randomization based on AI rating to make play more varied
        const randomization = (3000 - this.rating) / 10000;
        score += (Math.random() - 0.5) * randomization;

        return score;
    }

    // Get AI info for display
    getAIInfo() {
        return {
            name: this.botName,
            rating: this.rating,
            depth: this.maxDepth
        };
    }
}
