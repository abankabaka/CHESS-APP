// Leaderboard functionality
class LeaderboardManager {
    constructor() {
        this.players = [];
        this.currentUser = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadLeaderboard();
        
        if (auth.isAuthenticated()) {
            this.currentUser = auth.getCurrentUser();
        }
    }

    bindEvents() {
        document.getElementById('refreshLeaderboardBtn')?.addEventListener('click', () => {
            this.loadLeaderboard();
        });

        document.getElementById('logoutBtn')?.addEventListener('click', () => {
            auth.logout();
            window.location.href = 'login.html';
        });
    }

    async loadLeaderboard() {
        try {
            const response = await api.getLeaderboard(50);
            this.players = response.players || [];
            this.renderLeaderboard();
            this.renderTopPlayers();
            
            if (this.currentUser) {
                this.renderYourRanking();
            }
        } catch (error) {
            console.error('Failed to load leaderboard:', error);
            this.renderError('Failed to load leaderboard');
        }
    }

    renderLeaderboard() {
        const content = document.getElementById('leaderboardContent');
        
        if (this.players.length === 0) {
            content.innerHTML = `
                <div class="text-center text-secondary">
                    <p>No players found</p>
                </div>
            `;
            return;
        }

        const tableHTML = `
            <table class="leaderboard-table">
                <thead>
                    <tr>
                        <th>Rank</th>
                        <th>Player</th>
                        <th>Rating</th>
                        <th>Games</th>
                        <th>Wins</th>
                        <th>Losses</th>
                        <th>Draws</th>
                        <th>Win Rate</th>
                    </tr>
                </thead>
                <tbody>
                    ${this.players.map((player, index) => this.renderPlayerRow(player, index + 1)).join('')}
                </tbody>
            </table>
        `;

        content.innerHTML = tableHTML;
    }

    renderPlayerRow(player, rank) {
        const isCurrentUser = this.currentUser && player.id === this.currentUser.id;
        const rankClass = this.getRankClass(rank);
        const rowClass = isCurrentUser ? 'style="background-color: var(--hover-bg);"' : '';
        
        return `
            <tr ${rowClass}>
                <td><span class="rank ${rankClass}">#${rank}</span></td>
                <td>
                    <strong>${player.username}</strong>
                    ${isCurrentUser ? '<span style="color: var(--accent-green);"> (You)</span>' : ''}
                </td>
                <td><span class="rating">${player.rating}</span></td>
                <td>${player.games_played}</td>
                <td>${player.wins}</td>
                <td>${player.losses}</td>
                <td>${player.draws}</td>
                <td>${player.win_rate}%</td>
            </tr>
        `;
    }

    getRankClass(rank) {
        switch (rank) {
            case 1: return 'gold';
            case 2: return 'silver';
            case 3: return 'bronze';
            default: return '';
        }
    }

    renderTopPlayers() {
        const topSection = document.getElementById('topPlayersSection');
        
        if (this.players.length < 3) {
            topSection.style.display = 'none';
            return;
        }

        topSection.style.display = 'grid';

        // First place
        const first = this.players[0];
        document.getElementById('firstPlace').innerHTML = `
            <h4>${first.username}</h4>
            <div class="rating" style="font-size: 2rem;">${first.rating}</div>
            <div class="text-secondary">${first.games_played} games • ${first.win_rate}% win rate</div>
        `;

        // Second place
        const second = this.players[1];
        document.getElementById('secondPlace').innerHTML = `
            <h4>${second.username}</h4>
            <div class="rating" style="font-size: 2rem;">${second.rating}</div>
            <div class="text-secondary">${second.games_played} games • ${second.win_rate}% win rate</div>
        `;

        // Third place
        const third = this.players[2];
        document.getElementById('thirdPlace').innerHTML = `
            <h4>${third.username}</h4>
            <div class="rating" style="font-size: 2rem;">${third.rating}</div>
            <div class="text-secondary">${third.games_played} games • ${third.win_rate}% win rate</div>
        `;
    }

    renderYourRanking() {
        const userRank = this.players.findIndex(p => p.id === this.currentUser.id);
        
        if (userRank === -1) {
            return; // User not in leaderboard (no games played)
        }

        const rankingCard = document.getElementById('yourRankingCard');
        const content = document.getElementById('yourRankingContent');
        
        rankingCard.style.display = 'block';
        
        const player = this.players[userRank];
        const rank = userRank + 1;
        
        content.innerHTML = `
            <div class="grid grid-4">
                <div class="text-center">
                    <div class="text-secondary">Your Rank</div>
                    <div class="rank" style="font-size: 2rem;">#${rank}</div>
                </div>
                <div class="text-center">
                    <div class="text-secondary">Rating</div>
                    <div class="rating" style="font-size: 2rem;">${player.rating}</div>
                </div>
                <div class="text-center">
                    <div class="text-secondary">Win Rate</div>
                    <div style="font-size: 2rem;">${player.win_rate}%</div>
                </div>
                <div class="text-center">
                    <div class="text-secondary">Games</div>
                    <div style="font-size: 2rem;">${player.games_played}</div>
                </div>
            </div>
            <div class="mt-2 text-center">
                <a href="profile.html" class="btn">View Profile</a>
            </div>
        `;
    }

    renderError(message) {
        const content = document.getElementById('leaderboardContent');
        content.innerHTML = `
            <div class="text-center text-secondary">
                <p>${message}</p>
                <button class="btn" onclick="leaderboard.loadLeaderboard()">Retry</button>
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

// Initialize leaderboard when DOM is ready
let leaderboard;
document.addEventListener('DOMContentLoaded', () => {
    leaderboard = new LeaderboardManager();
});
