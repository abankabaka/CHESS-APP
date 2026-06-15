const express = require('express');
const router = express.Router();
const { register, login, validateRegister, validateLogin } = require('../controllers/authController');

// Register new user
router.post('/register', validateRegister, register);

// Login user
router.post('/login', validateLogin, login);

module.exports = router;
