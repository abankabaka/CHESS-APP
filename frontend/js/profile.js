// Profile page functionality
class ProfileManager {
    constructor() {
        this.userProfile = null;
        this.init();
    }

    init() {
        if (!auth.requireAuth()) return;
        
        this.bindEvents();
        this.loadProfile();
    }

    bindEvents() {
        document.getElementById('logoutBtn')?.addEventListener('click', () => {
            auth.logout();
            window.location.href = 'login.html';
        });
    }

    async loadProfile() {
        try {
            const response = await api.getProfile();
            this.userProfile = response;
            this.renderProfile(response);
            this.renderStats(response.user);
            this.renderRecentGames(response.recentGames || []);
        } catch (error) {
            console.error('Failed to load profile:', error);
            this.renderError('Failed to load profile');
        }
    }

    renderProfile(profile) {
        const content = document.getElementById('profileContent');
        
        content.innerHTML = `
            <div class="grid grid-2">
                <div>
                    <h2>${profile.user.username}</h2>
                    <p class="text-secondary">${profile.user.email}</p>
                    <p>Member since ${new Date(profile.user.created_at).toLocaleDateString()}</p>
                </div>
                <div class="text-right">
                    <div class="rating" style="font-size: 2.5rem;">${profile.user.rating}</div>
                    <div class="text-secondary">Current Rating</div>
                </div>
            </div>
        `;
    }

    renderStats(user) {
        // Show stats grid
        document.getElementById('statsGrid').style.display = 'grid';
        
        document.getElementById('profileRating').textContent = user.rating;
        document.getElementById('profileWinRate').textContent = 
            user.games_played > 0 ? Math.round((user.wins / user.games_played) * 100) + '%' : '0%';
        document.getElementById('profileGames').textContent = user.games_played;
    }

    renderRecentGames(games) {
        const card = document.getElementById('recentGamesCard');
        const list = document.getElementById('recentGamesList');
        
        if (games.length === 0) {
            list.innerHTML = `
                <div class="text-center text-secondary">
                    <p>No recent games</p>
                </div>
            `;
            return;
        }

        const gamesHTML = games.map(game => {
            const result = this.getGameResult(game);
            const resultClass = result === 'Won' ? 'text-success' : 
                              result === 'Lost' ? 'text-danger' : 'text-secondary';
            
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

        list.innerHTML = gamesHTML;
        card.style.display = 'block';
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
        return `${Math.floor(diffMins / 1440)} days ago`;
    }

    renderError(message) {
        const content = document.getElementById('profileContent');
        content.innerHTML = `
            <div class="text-center text-secondary">
                <p>${message}</p>
                <button class="btn" onclick="profileManager.loadProfile()">Retry</button>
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

// Initialize profile manager when DOM is ready
let profileManager;
document.addEventListener('DOMContentLoaded', () => {
    profileManager = new ProfileManager();
});
