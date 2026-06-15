// API Service - Centralized API calls
class ApiService {
    constructor() {
        this.baseURL = 'http://localhost:3000/api';
        this.token = localStorage.getItem('authToken');
    }

    // Generic request method
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        // Add auth token if available
        if (this.token) {
            config.headers.Authorization = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error?.message || 'Request failed');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Auth endpoints
    async register(userData) {
        return this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    }

    async login(credentials) {
        const data = await this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
        
        // Store token and user data
        if (data.token) {
            this.token = data.token;
            localStorage.setItem('authToken', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
        }
        
        return data;
    }

    logout() {
        this.token = null;
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
    }

    // User endpoints
    async getProfile() {
        return this.request('/users/profile');
    }

    async getUserStats() {
        return this.request('/users/stats');
    }

    async getLeaderboard(limit = 20, offset = 0) {
        return this.request(`/users/leaderboard?limit=${limit}&offset=${offset}`);
    }

    // Game endpoints
    async createGame(mode = 'vs_human', aiDifficulty = 2) {
        return this.request('/games/create', {
            method: 'POST',
            body: JSON.stringify({ mode, aiDifficulty })
        });
    }

    async joinGame(gameId) {
        return this.request(`/games/${gameId}/join`, {
            method: 'POST'
        });
    }

    async getGame(gameId) {
        return this.request(`/games/${gameId}`);
    }

    async makeMove(gameId, moveData) {
        return this.request(`/games/${gameId}/move`, {
            method: 'POST',
            body: JSON.stringify(moveData)
        });
    }

    async getAvailableGames() {
        return this.request('/games/available');
    }

    // Helper methods
    isAuthenticated() {
        return !!this.token;
    }

    getCurrentUser() {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    }

    getAuthHeader() {
        return this.token ? `Bearer ${this.token}` : null;
    }
}

// Create global API instance
const api = new ApiService();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ApiService;
}
