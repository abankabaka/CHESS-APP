// Lobby functionality
class LobbyManager {
    constructor() {
        this.games = [];
        this.userStats = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadInitialData();
    }

    bindEvents() {
        // Create game button
        document.getElementById('createGameBtn')?.addEventListener('click', () => {
            this.showCreateGameModal();
        });

        // Play AI button
        document.getElementById('playAIBtn')?.addEventListener('click', () => {
            this.createAIGame();
        });

        // Refresh games button
        document.getElementById('refreshGamesBtn')?.addEventListener('click', () => {
            this.loadAvailableGames();
        });

        // Modal events
        document.getElementById('confirmCreateBtn')?.addEventListener('click', () => {
            this.confirmCreateGame();
        });

        document.getElementById('cancelCreateBtn')?.addEventListener('click', () => {
            this.hideCreateGameModal();
        });

        document.querySelector('.close-btn')?.addEventListener('click', () => {
            this.hideCreateGameModal();
        });

        // Game mode change
        document.getElementById('gameMode')?.addEventListener('change', (e) => {
            const aiGroup = document.getElementById('aiDifficultyGroup');
            if (e.target.value === 'vs_ai') {
                aiGroup.style.display = 'block';
            } else {
                aiGroup.style.display = 'none';
            }
        });

        // Logout button
        document.getElementById('logoutBtn')?.addEventListener('click', () => {
            auth.logout();
            window.location.href = 'login.html';
        });
    }

    async loadInitialData() {
        if (auth.isAuthenticated()) {
            // Load statistics and local data (user stats, activity)
            try { await this.loadUserStats(); } catch (e) { console.error(e); }
            try { await this.loadRecentActivity(); } catch (e) { console.error(e); }
            
            // Always load available games as a priority
            await this.loadAvailableGames();
        } else {
            await this.loadAvailableGames();
        }
    }

    async loadUserStats() {
        try {
            const stats = await api.getUserStats();
            this.userStats = stats;
            this.updateUserStatsUI(stats);
        } catch (error) {
            console.error('Failed to load user stats:', error);
        }
    }

    updateUserStatsUI(stats) {
        const userStatsCard = document.getElementById('userStatsCard');
        if (userStatsCard) {
            userStatsCard.style.display = 'block';
        }

        // Update stats
        document.getElementById('userRating').textContent = auth.getCurrentUser()?.rating || 1200;
        document.getElementById('gamesPlayed').textContent = stats.total_games || 0;
        document.getElementById('wins').textContent = stats.wins || 0;
        document.getElementById('winRate').textContent = `${stats.win_rate || 0}%`;
    }

    async loadAvailableGames() {
        try {
            const response = await api.getAvailableGames();
            this.games = response.games || [];
            this.renderGamesList();
        } catch (error) {
            console.error('Failed to load available games:', error);
            this.renderGamesError('Failed to load games');
        }
    }

    renderGamesList() {
        const gamesList = document.getElementById('gamesList');
        
        if (this.games.length === 0) {
            gamesList.innerHTML = `
                <div class="text-center text-secondary">
                    <p>No available games. Create a new one!</p>
                </div>
            `;
            return;
        }

        const gamesHTML = this.games.map(game => `
            <div class="game-item">
                <div class="game-info">
                    <div class="game-mode">vs Human</div>
                    <div class="game-players">Created by ${game.player1_username}</div>
                    <div class="game-time">${this.formatTime(game.created_at)}</div>
                </div>
                <button class="btn" onclick="lobby.joinGame('${game.id}')">
                    Join Game
                </button>
            </div>
        `).join('');

        gamesList.innerHTML = gamesHTML;
    }

    renderGamesError(message) {
        const gamesList = document.getElementById('gamesList');
        gamesList.innerHTML = `
            <div class="text-center text-secondary">
                <p>${message}</p>
                <button class="btn" onclick="lobby.loadAvailableGames()">Retry</button>
            </div>
        `;
    }

    async loadRecentActivity() {
        try {
            const profile = await api.getProfile();
            this.renderRecentActivity(profile.recentGames || []);
        } catch (error) {
            console.error('Failed to load recent activity:', error);
        }
    }

    renderRecentActivity(games) {
        const recentActivity = document.getElementById('recentActivity');
        
        if (games.length === 0) {
            recentActivity.innerHTML = `
                <div class="text-center text-secondary">
                    <p>No recent activity</p>
                </div>
            `;
            return;
        }

        const activityHTML = games.slice(0, 5).map(game => {
            const result = this.getGameResult(game, auth.getCurrentUser().id);
            const resultClass = result === 'Won' ? 'text-success' : result === 'Lost' ? 'text-danger' : 'text-secondary';
            
            return `
                <div class="game-item">
                    <div class="game-info">
                        <div class="game-mode">${game.mode === 'vs_human' ? 'vs Human' : 'vs AI'}</div>
                        <div class="game-players">
                            ${game.player1_username} vs ${game.player2_username || 'AI'}
                        </div>
                        <div class="game-time">${this.formatTime(game.created_at)}</div>
                    </div>
                    <div class="${resultClass}">${result}</div>
                </div>
            `;
        }).join('');

        recentActivity.innerHTML = activityHTML;
    }

    getGameResult(game, userId) {
        if (game.status === 'completed') {
            if (game.winner_id === userId) return 'Won';
            if (game.winner_id === null) return 'Draw';
            return 'Lost';
        }
        return 'In Progress';
    }

    showCreateGameModal() {
        if (!auth.isAuthenticated()) {
            showToast('Please login to create a game', 'error');
            window.location.href = 'login.html';
            return;
        }

        const modal = document.getElementById('createGameModal');
        modal.classList.remove('hidden');
    }

    hideCreateGameModal() {
        const modal = document.getElementById('createGameModal');
        modal.classList.add('hidden');
    }

    async confirmCreateGame() {
        const mode = document.getElementById('gameMode').value;
        const aiDifficulty = document.getElementById('aiDifficulty').value;

        try {
            const game = await api.createGame(mode, parseInt(aiDifficulty));
            
            this.hideCreateGameModal();
            showToast('Game created successfully!', 'success');
            
            // Redirect to game page
            window.location.href = `game.html?id=${game.game.id}`;
        } catch (error) {
            showToast('Failed to create game: ' + error.message, 'error');
        }
    }

    async createAIGame() {
        if (!auth.isAuthenticated()) {
            showToast('Please login to play vs AI', 'error');
            window.location.href = 'login.html';
            return;
        }

        try {
            const game = await api.createGame('vs_ai', 2);
            showToast('AI game created!', 'success');
            window.location.href = `game.html?id=${game.game.id}`;
        } catch (error) {
            showToast('Failed to create AI game: ' + error.message, 'error');
        }
    }

    async joinGame(gameId) {
        if (!auth.isAuthenticated()) {
            showToast('Please login to join a game', 'error');
            window.location.href = 'login.html';
            return;
        }

        try {
            const game = await api.joinGame(gameId);
            showToast('Joined game successfully!', 'success');
            window.location.href = `game.html?id=${gameId}`;
        } catch (error) {
            showToast('Failed to join game: ' + error.message, 'error');
        }
    }

    formatTime(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        
        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins} min ago`;
        if (diffMins < 1440) return `${Math.floor(diffMins / 60)} hours ago`;
        return `${Math.floor(diffMins / 1440)} days ago`;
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

// Initialize lobby when DOM is ready
let lobby;
document.addEventListener('DOMContentLoaded', () => {
    lobby = new LobbyManager();
});
