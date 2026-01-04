const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middlewares/auth');  

// Регистрация и подтверждение email
router.post('/signup', authController.signup);
router.get('/verify', authController.verify);
router.post('/verify', authController.verify); 
router.post('/verify/resend', authController.verifyResend);

// Авторизация и токены
router.post('/signin', authController.signin);
router.post('/refresh', authController.refresh);
router.post('/logout', authenticateToken, authController.logout);
router.post('/logout/all', authenticateToken, authController.logoutAll);

// Восстановление пароля
router.post('/recovery/request', authController.recoveryRequest);
router.post('/recovery/reset', authController.recoveryReset);

module.exports = router;