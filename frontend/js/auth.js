// Authentication Service
class AuthService {
    constructor() {
        this.user = null;
        this.token = localStorage.getItem('authToken');
        this.init();
    }

    init() {
        try {
            // Safety check for dependencies
            if (typeof api === 'undefined') {
                console.error('ApiService (api.js) not loaded before auth.js');
                return;
            }

            // Check if user is logged in on page load
            if (this.token) {
                const userData = localStorage.getItem('user');
                if (userData) {
                    try {
                        this.user = JSON.parse(userData);
                    } catch (e) {
                        console.error('Failed to parse user data:', e);
                        this.logout();
                    }
                } else {
                    // Token exists but no user data, clear it
                    this.logout();
                }
            }
            
            // Update UI based on auth state
            this.updateAuthUI();
        } catch (error) {
            console.error('Auth initialization error:', error);
        }
    }

    // Check if user is authenticated
    isAuthenticated() {
        return !!this.token && !!this.user;
    }

    // Get current user
    getCurrentUser() {
        return this.user;
    }

    // Login user
    async login(email, password) {
        try {
            const response = await api.login({ email, password });
            
            if (response.token && response.user) {
                this.token = response.token;
                this.user = response.user;
                
                localStorage.setItem('authToken', response.token);
                localStorage.setItem('user', JSON.stringify(response.user));
                
                this.updateAuthUI();
                return { success: true, user: response.user };
            }
            
            return { success: false, error: 'Login failed' };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Register user
    async register(userData) {
        try {
            const response = await api.register(userData);
            
            if (response.token && response.user) {
                this.token = response.token;
                this.user = response.user;
                
                localStorage.setItem('authToken', response.token);
                localStorage.setItem('user', JSON.stringify(response.user));
                
                this.updateAuthUI();
                return { success: true, user: response.user };
            }
            
            return { success: false, error: 'Registration failed' };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Logout user
    logout() {
        this.token = null;
        this.user = null;
        
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        
        api.logout();
        this.updateAuthUI();
    }

    // Update UI based on auth state
    updateAuthUI() {
        const userSection = document.getElementById('userSection');
        const authSection = document.getElementById('authSection');
        const usernameElements = document.querySelectorAll('#username');
        const ratingElements = document.querySelectorAll('#userRating');

        if (this.isAuthenticated()) {
            // Show user info, hide auth buttons
            if (userSection) userSection.classList.remove('hidden');
            if (authSection) authSection.classList.add('hidden');

            // Update username and rating
            usernameElements.forEach(el => {
                if (el) el.textContent = this.user.username;
            });
            
            ratingElements.forEach(el => {
                if (el) el.textContent = this.user.rating || 1200;
            });
        } else {
            // Show auth buttons, hide user info
            if (userSection) userSection.classList.add('hidden');
            if (authSection) authSection.classList.remove('hidden');
        }
    }

    // Redirect if not authenticated
    requireAuth() {
        if (!this.isAuthenticated()) {
            window.location.href = 'login.html';
            return false;
        }
        return true;
    }

    // Get authorization header
    getAuthHeader() {
        return this.token ? `Bearer ${this.token}` : null;
    }
}

// Create global auth instance
const auth = new AuthService();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthService;
}
