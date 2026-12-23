const rateLimit = require('express-rate-limit');

const resendVerificationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 3,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Слишком много запросов на повторную отправку письма. Попробуйте позже.', retryAfter: 900 }
});

const recoveryRequestLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Слишком много запросов на восстановление пароля. Попробуйте позже.', retryAfter: 900 }
});

const signinLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Слишком много попыток входа. Попробуйте позже.', retryAfter: 900 }
});

module.exports = { resendVerificationLimiter, recoveryRequestLimiter, signinLimiter };