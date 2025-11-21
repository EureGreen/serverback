const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// POST /auth/signup - Регистрация нового пользователя
router.post('/signup', authController.signup);

// POST /auth/signin - Авторизация
router.post('/signin', authController.signin);

// POST /auth/refresh - Обновление токенов
router.post('/refresh', authController.refresh);

// POST /auth/recovery/request - Запрос восстановления пароля
router.post('/recovery/request', authController.recoveryRequest);

// POST /auth/recovery/reset - Сброс пароля по токену
router.post('/recovery/reset', authController.recoveryReset);

// GET /auth/verify - Подтверждение email по токену
router.get('/verify', authController.verify);

// POST /auth/verify/resend - Повторная отправка письма подтверждения
router.post('/verify/resend', authController.verifyResend);

module.exports = router;