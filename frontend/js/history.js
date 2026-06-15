// Game history functionality
class HistoryManager {
    constructor() {
        this.games = [];
        this.filteredGames = [];
        this.currentFilter = 'all';
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadHistory();
    }

    bindEvents() {
        document.getElementById('refreshHistoryBtn')?.addEventListener('click', () => {
            this.loadHistory();
        });

        document.getElementById('filterMode')?.addEventListener('change', (e) => {
            this.currentFilter = e.target.value;
            this.filterGames();
        });

        document.getElementById('logoutBtn')?.addEventListener('click', () => {
            auth.logout();
            window.location.href = 'login.html';
        });

        // Modal events
        document.getElementById('closeGameDetailsBtn')?.addEventListener('click', () => {
            this.hideGameDetailsModal();
        });

        document.getElementById('replayGameBtn')?.addEventListener('click', () => {
            this.replayGame();
        });
    }

    async loadHistory() {
        if (!auth.isAuthenticated()) {
            window.location.href = 'login.html';
            return;
        }

        try {
            const profile = await api.getProfile();
            this.games = profile.recentGames || [];
            this.filterGames();
            this.renderStats();
        } catch (error) {
            console.error('Failed to load history:', error);
            this.renderError('Failed to load game history');
        }
    }

    filterGames() {
        switch (this.currentFilter) {
            case 'wins':
                this.filteredGames = this.games.filter(game => 
                    game.status === 'completed' && game.winner_id === auth.getCurrentUser().id
                );
                break;
            case 'losses':
                this.filteredGames = this.games.filter(game => 
                    game.status === 'completed' && 
                    game.winner_id !== null && 
                    game.winner_id !== auth.getCurrentUser().id
                );
                break;
            case 'draws':
                this.filteredGames = this.games.filter(game => 
                    game.status === 'completed' && game.winner_id === null
                );
                break;
            case 'vs_human':
                this.filteredGames = this.games.filter(game => game.mode === 'vs_human');
                break;
            case 'vs_ai':
                this.filteredGames = this.games.filter(game => game.mode === 'vs_ai');
                break;
            default:
                this.filteredGames = [...this.games];
        }

        this.renderHistory();
    }

    renderHistory() {
        const content = document.getElementById('historyContent');
        
        if (this.filteredGames.length === 0) {
            content.innerHTML = `
                <div class="text-center text-secondary">
                    <p>No games found for this filter</p>
                    <button class="btn" onclick="historyManager.clearFilter()">Clear Filter</button>
                </div>
            `;
            return;
        }

        const gamesHTML = this.filteredGames.map(game => {
            const result = this.getGameResult(game);
            const resultClass = result === 'Won' ? 'text-success' : 
                              result === 'Lost' ? 'text-danger' : 'text-secondary';
            
            return `
                <div class="game-item" onclick="historyManager.showGameDetails('${game.id}')">
                    <div class="game-info">
                        <div class="game-mode">${game.mode === 'vs_human' ? 'vs Human' : 'vs AI'}</div>
                        <div class="game-players">
                            ${game.player1_username} vs ${game.player2_username || 'AI'}
                        </div>
                        <div class="game-time">${this.formatTime(game.created_at)}</div>
                        <div class="game-moves">${game.total_moves || 0} moves</div>
                    </div>
                    <div class="${resultClass}">${result}</div>
                </div>
            `;
        }).join('');

        content.innerHTML = gamesHTML;
    }

    renderStats() {
        const statsCard = document.getElementById('statsSummary');
        const total = this.games.length;
        const wins = this.games.filter(g => 
            g.status === 'completed' && g.winner_id === auth.getCurrentUser().id
        ).length;
        const losses = this.games.filter(g => 
            g.status === 'completed' && g.winner_id !== null && g.winner_id !== auth.getCurrentUser().id
        ).length;
        const draws = this.games.filter(g => 
            g.status === 'completed' && g.winner_id === null
        ).length;

        document.getElementById('statTotal').textContent = total;
        document.getElementById('statWins').textContent = wins;
        document.getElementById('statLosses').textContent = losses;
        document.getElementById('statDraws').textContent = draws;

        if (total > 0) {
            statsCard.style.display = 'block';
        }
    }

    getGameResult(game) {
        if (game.status === 'completed') {
            const user = auth.getCurrentUser();
            if (game.winner_id === user.id) return 'Won';
            if (game.winner_id === null) return 'Draw';
            return 'Lost';
        }
        return 'In Progress';
    }

    formatTime(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        
        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins} min ago`;
        if (diffMins < 1440) return `${Math.floor(diffMins / 60)} hours ago`;
        return date.toLocaleDateString();
    }

    clearFilter() {
        document.getElementById('filterMode').value = 'all';
        this.currentFilter = 'all';
        this.filterGames();
    }

    async showGameDetails(gameId) {
        try {
            const response = await api.getGame(gameId);
            const game = response.game;
            const moves = response.moves || [];
            
            this.renderGameDetails(game, moves);
            document.getElementById('gameDetailsModal').classList.remove('hidden');
        } catch (error) {
            console.error('Failed to load game details:', error);
            showToast('Failed to load game details', 'error');
        }
    }

    renderGameDetails(game, moves) {
        const content = document.getElementById('gameDetailsContent');
        const movesList = document.getElementById('gameMovesList');
        
        const result = this.getGameResult(game);
        const resultClass = result === 'Won' ? 'text-success' : 
                          result === 'Lost' ? 'text-danger' : 'text-secondary';
        
        content.innerHTML = `
            <div class="grid grid-2">
                <div>
                    <h4>Game Information</h4>
                    <p><strong>Mode:</strong> ${game.mode === 'vs_human' ? 'vs Human' : 'vs AI'}</p>
                    <p><strong>Status:</strong> ${game.status}</p>
                    <p><strong>Result:</strong> <span class="${resultClass}">${result}</span></p>
                    <p><strong>Date:</strong> ${new Date(game.created_at).toLocaleString()}</p>
                </div>
                <div>
                    <h4>Players</h4>
                    <p><strong>White:</strong> ${game.player1_username}</p>
                    <p><strong>Black:</strong> ${game.player2_username || 'AI'}</p>
                    <p><strong>Total Moves:</strong> ${game.total_moves || 0}</p>
                </div>
            </div>
        `;

        if (moves.length > 0) {
            let movesHTML = '';
            for (let i = 0; i < moves.length; i += 2) {
                const moveNumber = Math.floor(i / 2) + 1;
                const whiteMove = moves[i];
                const blackMove = moves[i + 1];
                
                movesHTML += `
                    <div class="move-pair">
                        <span class="move-number">${moveNumber}.</span>
                        <span>${whiteMove.move}</span>
                        ${blackMove ? `<span>${blackMove.move}</span>` : ''}
                    </div>
                `;
            }
            
            movesList.innerHTML = movesHTML;
        } else {
            movesList.innerHTML = '<div class="text-secondary text-center">No moves recorded</div>';
        }
    }

    hideGameDetailsModal() {
        document.getElementById('gameDetailsModal').classList.add('hidden');
    }

    replayGame() {
        // This would open a replay view
        showToast('Game replay feature coming soon!', 'info');
    }

    renderError(message) {
        const content = document.getElementById('historyContent');
        content.innerHTML = `
            <div class="text-center text-secondary">
                <p>${message}</p>
                <button class="btn" onclick="historyManager.loadHistory()">Retry</button>
            </div>
        `;
    }
}

// Toast notification function
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    const container = document.getElementById('toastContainer');
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Initialize history manager when DOM is ready
let historyManager;
document.addEventListener('DOMContentLoaded', () => {
    historyManager = new HistoryManager();
});
