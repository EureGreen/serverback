const { User, RefreshToken, EmailVerificationToken, PasswordResetToken } = require('../models');
const { Op } = require('sequelize');

const authController = {
    // Регистрация нового пользователя
    signup: async (req, res) => {
        try {
            const { name, email, password } = req.body;

            if (!name || !email || !password) {
                return res.status(400).json({ error: 'Все поля обязательны' });
            }

            if (password.length < 6) {
                return res.status(400).json({ error: 'Пароль должен содержать минимум 6 символов' });
            }

            const existingUser = await User.findOne({ where: { email } });
            if (existingUser) {
                return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
            }

            // Создаем пользователя
            const user = await User.create({
                name,
                email,
                passwordHash: password,
                role: 'user'
            });

            // Генерируем токен верификации
            const verificationToken = await user.generateEmailVerificationToken();

            console.log(`Verification token for ${email}: ${verificationToken}`);

            res.status(201).json({
                message: 'Пользователь успешно зарегистрирован. Проверьте email для подтверждения.',
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role
                }
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Авторизация
    signin: async (req, res) => {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                return res.status(400).json({ error: 'Email и пароль обязательны' });
            }

            const user = await User.findOne({ where: { email } });

            if (!user || !(await user.comparePassword(password))) {
                return res.status(401).json({ error: 'Неверный email или пароль' });
            }

            if (user.isBlocked) {
                return res.status(403).json({ error: 'Аккаунт заблокирован' });
            }

            if (!user.isEmailVerified) {
                return res.status(403).json({ error: 'Email не подтвержден' });
            }

            const accessToken = user.generateAuthToken();
            const refreshToken = await user.generateRefreshToken();

            res.json({
                message: 'Успешный вход',
                accessToken,
                refreshToken,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    avatarUrl: user.avatarUrl,
                    isEmailVerified: user.isEmailVerified
                }
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Обновление токенов
    refresh: async (req, res) => {
        try {
            const { refreshToken } = req.body;

            if (!refreshToken) {
                return res.status(400).json({ error: 'Refresh token обязателен' });
            }

            const user = await User.findByRefreshToken(refreshToken);
            if (!user) {
                return res.status(403).json({ error: 'Неверный refresh token' });
            }

            if (user.isBlocked) {
                return res.status(403).json({ error: 'Аккаунт заблокирован' });
            }

            const accessToken = user.generateAuthToken();
            const newRefreshToken = await user.generateRefreshToken();

            // Отзываем старый refresh token
            await RefreshToken.update(
                { isRevoked: true },
                { where: { token: refreshToken } }
            );

            res.json({
                accessToken,
                refreshToken: newRefreshToken
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Запрос восстановления пароля
    recoveryRequest: async (req, res) => {
        try {
            const { email } = req.body;

            const user = await User.findOne({ where: { email } });
            if (!user) {
                return res.json({ message: 'Если email существует, инструкции по сбросу пароля будут отправлены' });
            }

            if (user.isBlocked) {
                return res.status(403).json({ error: 'Аккаунт заблокирован' });
            }

            const resetToken = await user.generatePasswordResetToken();

            console.log(`Password reset token for ${email}: ${resetToken}`);

            res.json({ message: 'Если email существует, инструкции по сбросу пароля будут отправлены' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Сброс пароля по токену
    recoveryReset: async (req, res) => {
        try {
            const { token, newPassword } = req.body;

            if (!token || !newPassword) {
                return res.status(400).json({ error: 'Токен и новый пароль обязательны' });
            }

            if (newPassword.length < 6) {
                return res.status(400).json({ error: 'Пароль должен содержать минимум 6 символов' });
            }

            const resetToken = await PasswordResetToken.findOne({
                where: {
                    token,
                    expiresAt: { [Op.gt]: new Date() },
                    usedAt: null
                },
                include: [User]
            });

            if (!resetToken) {
                return res.status(400).json({ error: 'Неверный или просроченный токен' });
            }

            if (resetToken.User.isBlocked) {
                return res.status(403).json({ error: 'Аккаунт заблокирован' });
            }

            // Обновляем пароль
            resetToken.User.passwordHash = newPassword;
            await resetToken.User.save();

            // Помечаем токен как использованный
            resetToken.usedAt = new Date();
            await resetToken.save();

            res.json({ message: 'Пароль успешно изменен' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Подтверждение email по токену
    verify: async (req, res) => {
        try {
            const { token } = req.query;

            const verificationToken = await EmailVerificationToken.findOne({
                where: {
                    token,
                    expiresAt: { [Op.gt]: new Date() },
                    usedAt: null
                },
                include: [User]
            });

            if (!verificationToken) {
                return res.status(400).json({ error: 'Неверный или просроченный токен верификации' });
            }

            // Подтверждаем email
            verificationToken.User.isEmailVerified = true;
            await verificationToken.User.save();

            // Помечаем токен как использованный
            verificationToken.usedAt = new Date();
            await verificationToken.save();

            res.json({ message: 'Email успешно подтвержден' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Повторная отправка письма подтверждения
    verifyResend: async (req, res) => {
        try {
            const { email } = req.body;

            const user = await User.findOne({ where: { email } });
            if (!user) {
                return res.status(404).json({ error: 'Пользователь не найден' });
            }

            if (user.isEmailVerified) {
                return res.status(400).json({ error: 'Email уже подтвержден' });
            }

            if (user.isBlocked) {
                return res.status(403).json({ error: 'Аккаунт заблокирован' });
            }

            // Генерируем новый токен
            const verificationToken = await user.generateEmailVerificationToken();

            console.log(`New verification token for ${email}: ${verificationToken}`);

            res.json({ message: 'Письмо с подтверждением отправлено повторно' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = authController;