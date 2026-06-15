// Register page functionality
class RegisterManager {
    constructor() {
        this.init();
    }

    init() {
        this.bindEvents();
        
        // Check if already logged in
        if (auth.isAuthenticated()) {
            window.location.href = 'index.html';
        }
    }

    bindEvents() {
        const form = document.getElementById('registerForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleRegister();
            });
        }

        // Real-time validation
        document.getElementById('password')?.addEventListener('input', (e) => {
            this.validatePassword(e.target.value);
            this.validatePasswordMatch(); // Re-validate match when primary password changes
        });

        document.getElementById('confirmPassword')?.addEventListener('input', (e) => {
            this.validatePasswordMatch();
        });

        // Toggle password visibility
        document.getElementById('showPassword')?.addEventListener('change', (e) => {
            this.togglePasswordVisibility(e.target.checked);
        });
    }

    async handleRegister() {
        const username = document.getElementById('username').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        // Validation
        if (!this.validateForm(username, email, password, confirmPassword)) {
            return;
        }

        // Show loading state
        this.setLoading(true);
        this.hideError();

        try {
            const result = await auth.register({
                username,
                email,
                password
            });
            
            if (result.success) {
                showToast('Registration successful!', 'success');
                window.location.href = 'index.html';
            } else {
                this.showError(result.error || 'Registration failed');
            }
        } catch (error) {
            this.showError(error.message || 'Registration failed');
        } finally {
            this.setLoading(false);
        }
    }

    validateForm(username, email, password, confirmPassword) {
        // Username validation
        if (username.length < 3 || username.length > 20) {
            this.showError('Username must be 3-20 characters');
            return false;
        }

        if (!/^[a-zA-Z0-9_]+$/.test(username)) {
            this.showError('Username can only contain letters, numbers, and underscores');
            return false;
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            this.showError('Please enter a valid email address');
            return false;
        }

        // Password validation
        if (password.length < 6) {
            this.showError('Password must be at least 6 characters');
            return false;
        }

        if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
            this.showError('Password must contain uppercase, lowercase, and number');
            return false;
        }

        // Password match validation
        if (password !== confirmPassword) {
            this.showError('Passwords do not match');
            return false;
        }

        return true;
    }

    validatePassword(password) {
        const input = document.getElementById('password');
        let isValid = true;
        let message = '';

        if (password.length < 6) {
            isValid = false;
            message = 'Password must be at least 6 characters';
        } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
            isValid = false;
            message = 'Must contain uppercase, lowercase, and number';
        }

        // Update input styling
        if (password.length > 0) {
            if (isValid) {
                input.style.borderColor = 'var(--accent-green)';
            } else {
                input.style.borderColor = 'var(--accent-red)';
            }
        } else {
            input.style.borderColor = 'var(--border-color)';
        }

        return { isValid, message };
    }

    validatePasswordMatch() {
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const input = document.getElementById('confirmPassword');

        if (confirmPassword.length > 0) {
            if (password === confirmPassword) {
                input.style.borderColor = 'var(--accent-green)';
                this.hideError();
                return true;
            } else {
                input.style.borderColor = 'var(--accent-red)';
                this.showError('Passwords do not match');
                return false;
            }
        } else {
            input.style.borderColor = 'var(--border-color)';
            return true;
        }
    }

    togglePasswordVisibility(show) {
        const passwordInput = document.getElementById('password');
        const confirmInput = document.getElementById('confirmPassword');
        const type = show ? 'text' : 'password';
        
        if (passwordInput) passwordInput.type = type;
        if (confirmInput) confirmInput.type = type;
    }

    setLoading(isLoading) {
        const submitBtn = document.querySelector('#registerForm button[type="submit"]');
        const btnText = document.getElementById('registerBtnText');
        const spinner = document.getElementById('registerSpinner');

        if (isLoading) {
            submitBtn.disabled = true;
            btnText.classList.add('hidden');
            spinner.classList.remove('hidden');
        } else {
            submitBtn.disabled = false;
            btnText.classList.remove('hidden');
            spinner.classList.add('hidden');
        }
    }

    showError(message) {
        const errorElement = document.getElementById('errorMessage');
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.style.display = 'block';
        }
    }

    hideError() {
        const errorElement = document.getElementById('errorMessage');
        if (errorElement) {
            errorElement.style.display = 'none';
        }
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

// Initialize register manager when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new RegisterManager();
});
