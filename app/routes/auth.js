const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middlewares/auth');
const { resendVerificationLimiter, recoveryRequestLimiter, signinLimiter } = require('../middlewares/rateLimiters');

router.post('/signup', authController.signup);
router.get('/verify', authController.verify);
router.post('/verify', authController.verify);
router.post('/verify/resend', resendVerificationLimiter, authController.verifyResend);

router.post('/signin', signinLimiter, authController.signin);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.post('/logout/all', authenticateToken, authController.logoutAll);

router.post('/recovery/request', recoveryRequestLimiter, authController.recoveryRequest);
router.post('/recovery/reset', authController.recoveryReset);

module.exports = router;