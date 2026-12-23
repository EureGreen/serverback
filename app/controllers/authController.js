const { User, RefreshToken, EmailVerificationToken, PasswordResetToken } = require('../models');
const { Op } = require('sequelize');
const emailService = require('../services/emailService');
const { hashToken } = require('../utils/tokenHash');

const authController = {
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

      const user = await User.create({
        name, email, passwordHash: password,
        role: 'user', isEmailVerified: false, lastVerificationEmailSent: null
      });

      const verificationToken = await user.generateEmailVerificationToken();
      try {
        await emailService.sendVerificationEmail(user, verificationToken, false);
      } catch (emailError) {
        console.error('Failed to send verification email:', emailError);
      }

      await user.update({ lastVerificationEmailSent: new Date() });

      res.status(201).json({
        message: 'Пользователь успешно зарегистрирован. Проверьте email для подтверждения.',
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Ошибка при регистрации' });
    }
  },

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
        return res.status(403).json({ error: 'Email не подтвержден', code: 'EMAIL_NOT_VERIFIED' });
      }

      const accessToken = user.generateAuthToken();
      const refreshToken = await user.generateRefreshToken();

      res.json({
        message: 'Успешный вход', accessToken, refreshToken,
        user: { id: user.id, name: user.name, email: user.email, role: user.role, isEmailVerified: user.isEmailVerified }
      });
    } catch (error) {
      console.error('Signin error:', error);
      res.status(500).json({ error: 'Ошибка при входе' });
    }
  },

  verify: async (req, res) => {
    try {
      const token = req.query.token || req.body.token;

      if (!token) {
        return res.send(`
          <html><head><title>Подтверждение email</title></head>
          <body>
            <h2>Подтверждение email</h2>
            <form method="POST" action="/api/v1/auth/verify">
              <input type="text" name="token" placeholder="Введите токен" required>
              <button type="submit">Подтвердить email</button>
            </form>
          </body></html>
        `);
      }

      const verificationToken = await EmailVerificationToken.findOne({
        where: {
          tokenHash: hashToken(token),
          expiresAt: { [Op.gt]: new Date() },
          usedAt: null
        },
        include: [User]
      });

      if (!verificationToken) {
        return res.status(400).send(`
          <html><head><title>Ошибка</title></head>
          <body>
            <h2>Ошибка подтверждения email</h2>
            <p>Неверный или просроченный токен верификации.</p>
          </body></html>
        `);
      }

      if (verificationToken.User.isBlocked) {
        return res.status(403).send(`
          <html><head><title>Ошибка</title></head>
          <body>
            <h2>Аккаунт заблокирован</h2>
            <p>Подтверждение email невозможно для заблокированного аккаунта.</p>
          </body></html>
        `);
      }

      verificationToken.User.isEmailVerified = true;
      await verificationToken.User.save();

      verificationToken.usedAt = new Date();
      await verificationToken.save();

      res.send(`
        <html><head><title>Email подтвержден</title></head>
        <body>
          <h2>Email успешно подтвержден</h2>
          <p>Ваш email <strong>${verificationToken.User.email}</strong> подтвержден.</p>
        </body></html>
      `);
    } catch (error) {
      console.error('Verification error:', error);
      res.status(500).send('Ошибка при подтверждении email');
    }
  },

  verifyResend: async (req, res) => {
    try {
      const { email } = req.body;
      const user = await User.findOne({ where: { email } });

      if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
      if (user.isEmailVerified) return res.status(400).json({ error: 'Email уже подтвержден' });
      if (user.isBlocked) return res.status(403).json({ error: 'Аккаунт заблокирован' });

      const TWO_MINUTES = 2 * 60 * 1000;
      if (user.lastVerificationEmailSent &&
          new Date() - user.lastVerificationEmailSent < TWO_MINUTES) {
        return res.status(429).json({ error: 'Подождите 2 минуты перед повторной отправкой', retryAfter: 120 });
      }

      await EmailVerificationToken.update(
        { usedAt: new Date() },
        { where: { userId: user.id, usedAt: null } }
      );

      const verificationToken = await user.generateEmailVerificationToken();

      const result = await emailService.sendVerificationEmail(user, verificationToken, true);
      if (!result.success) {
        return res.status(429).json({ error: result.error || 'Ошибка при отправке письма', retryAfter: result.retryAfter });
      }

      await user.update({ lastVerificationEmailSent: new Date() });
      res.json({ message: 'Письмо с подтверждением отправлено повторно' });
    } catch (error) {
      console.error('Resend verification error:', error);
      res.status(500).json({ error: 'Ошибка при отправке письма' });
    }
  },

  refresh: async (req, res) => {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) return res.status(400).json({ error: 'Refresh token обязателен' });

      const user = await User.findByRefreshToken(refreshToken);
      if (!user) return res.status(403).json({ error: 'Неверный refresh token' });
      if (user.isBlocked) return res.status(403).json({ error: 'Аккаунт заблокирован' });
      if (!user.isEmailVerified) return res.status(403).json({ error: 'Требуется подтверждение email для обновления токенов' });

      const accessToken = user.generateAuthToken();
      const newRefreshToken = await user.generateRefreshToken();

      await RefreshToken.update(
        { isRevoked: true },
        { where: { tokenHash: hashToken(refreshToken) } }
      );

      res.json({
        accessToken, refreshToken: newRefreshToken,
        user: { id: user.id, name: user.name, email: user.email }
      });
    } catch (error) {
      console.error('Refresh token error:', error);
      res.status(500).json({ error: 'Ошибка при обновлении токенов' });
    }
  },

  logout: async (req, res) => {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) return res.status(400).json({ error: 'Refresh token обязателен' });

      await RefreshToken.update(
        { isRevoked: true },
        { where: { tokenHash: hashToken(refreshToken) } }
      );

      res.json({ message: 'Успешный выход из системы', logoutTime: new Date() });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ error: 'Ошибка при выходе' });
    }
  },

  logoutAll: async (req, res) => {
    try {
      const userId = req.user.id;
      await RefreshToken.update({ isRevoked: true }, { where: { userId } });
      res.json({ message: 'Выполнен выход со всех устройств' });
    } catch (error) {
      console.error('Logout all error:', error);
      res.status(500).json({ error: 'Ошибка при массовом выходе' });
    }
  },

  recoveryRequest: async (req, res) => {
    try {
      const { email } = req.body;
      const user = await User.findOne({ where: { email } });

      if (!user) {
        return res.json({ message: 'Если email существует, инструкции по сбросу пароля будут отправлены' });
      }
      if (user.isBlocked) return res.status(403).json({ error: 'Аккаунт заблокирован' });

      const FIVE_MINUTES = 5 * 60 * 1000;
      const lastResetRequest = await PasswordResetToken.findOne({
        where: { userId: user.id, createdAt: { [Op.gt]: new Date(Date.now() - FIVE_MINUTES) } }
      });
      if (lastResetRequest) {
        return res.status(429).json({ error: 'Запрос на сброс пароля уже был отправлен. Проверьте email или повторите позже.', retryAfter: 300 });
      }

      const resetToken = await user.generatePasswordResetToken();
      const result = await emailService.sendPasswordResetEmail(user, resetToken);
      if (!result.success) {
        return res.status(500).json({ error: 'Ошибка при отправке письма' });
      }

      res.json({ message: 'Если email существует, инструкции по сбросу пароля будут отправлены', expiresIn: '1 час' });
    } catch (error) {
      console.error('Recovery request error:', error);
      res.status(500).json({ error: 'Ошибка при запросе восстановления пароля' });
    }
  },

  recoveryReset: async (req, res) => {
    try {
      const { token, newPassword } = req.body;
      if (!token || !newPassword) return res.status(400).json({ error: 'Токен и новый пароль обязательны' });
      if (newPassword.length < 6) return res.status(400).json({ error: 'Пароль должен содержать минимум 6 символов' });

      const resetToken = await PasswordResetToken.findOne({
        where: {
          tokenHash: hashToken(token),
          expiresAt: { [Op.gt]: new Date() },
          usedAt: null
        },
        include: [User]
      });

      if (!resetToken) return res.status(400).json({ error: 'Неверный или просроченный токен' });
      if (resetToken.User.isBlocked) return res.status(403).json({ error: 'Аккаунт заблокирован' });

      resetToken.User.passwordHash = newPassword;
      await resetToken.User.save();

      resetToken.usedAt = new Date();
      await resetToken.save();

      try {
        await emailService.sendPasswordChangedNotification(resetToken.User);
      } catch (emailError) {
        console.error('Failed to send password change notification:', emailError);
      }

      await RefreshToken.update({ isRevoked: true }, { where: { userId: resetToken.User.id } });

      res.json({ message: 'Пароль успешно изменен', passwordChanged: true, timestamp: new Date() });
    } catch (error) {
      console.error('Password reset error:', error);
      res.status(500).json({ error: 'Ошибка при сбросе пароля' });
    }
  }
};

module.exports = authController;