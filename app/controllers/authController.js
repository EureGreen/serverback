const { User, RefreshToken, EmailVerificationToken, PasswordResetToken } = require('../models');
const { Op } = require('sequelize');
const transporter = require('../../config/emailConfig');
const bcrypt = require('bcrypt');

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

      const user = await User.create({
        name,
        email,
        passwordHash: password, 
        role: 'user',
        isEmailVerified: false,
        lastVerificationEmailSent: null
      });

      const verificationToken = await user.generateEmailVerificationToken();
      const verificationUrl = `${process.env.APP_URL}/api/v1/auth/verify?token=${verificationToken}`;
      
      try {
        await transporter.sendMail({
          from: process.env.EMAIL_FROM,
          to: email,
          subject: 'Подтверждение email',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #333;">Добро пожаловать, ${name}!</h2>
              <p>Спасибо за регистрацию в нашем сервисе.</p>
              <p>Для подтверждения вашего email перейдите по ссылке:</p>
              <div style="background: #f5f5f5; padding: 15px; margin: 20px 0; border-radius: 5px;">
                <a href="${verificationUrl}" style="color: #fff; background: #007bff; padding: 10px 20px; text-decoration: none; border-radius: 3px; display: inline-block;">
                  Подтвердить email
                </a>
              </div>
              <p>Или скопируйте ссылку в браузер:</p>
              <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
              <p>Ссылка действительна 24 часа.</p>
              <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
              <p style="font-size: 12px; color: #999;">Если вы не регистрировались, проигнорируйте это письмо.</p>
            </div>
          `
        });
        console.log(`Verification email sent to ${email}`);
      } catch (emailError) {
        console.error('Failed to send verification email:', emailError);
        // Не прерываем регистрацию, но логируем ошибку
      }

      await user.update({ lastVerificationEmailSent: new Date() });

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
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Ошибка при регистрации' });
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
        return res.status(403).json({ 
          error: 'Email не подтвержден',
          code: 'EMAIL_NOT_VERIFIED'
        });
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
          isEmailVerified: user.isEmailVerified
        }
      });

    } catch (error) {
      console.error('Signin error:', error);
      res.status(500).json({ error: 'Ошибка при входе' });
    }
  },

  // Подтверждение email по токену
verify: async (req, res) => {
  try {
    // Получаем токен из query string (GET) или тела запроса (POST)
    const token = req.query.token || req.body.token;
    
    if (!token) {
      // Если токена нет, показываем форму для ввода
      return res.send(`
        <html>
        <head>
          <title>Подтверждение email</title>
          <style>
            body { font-family: Arial, sans-serif; max-width: 500px; margin: 50px auto; padding: 20px; }
            .container { background: #f5f5f5; padding: 30px; border-radius: 10px; }
            input { width: 100%; padding: 10px; margin: 10px 0; border: 1px solid #ddd; }
            button { background: #007bff; color: white; padding: 10px 20px; border: none; cursor: pointer; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>Подтверждение email</h2>
            <p>Введите токен из письма:</p>
            <form method="POST" action="/api/v1/auth/verify">
              <input type="text" name="token" placeholder="Введите токен" required>
              <button type="submit">Подтвердить email</button>
            </form>
            <p style="margin-top: 20px; font-size: 14px; color: #666;">
              Токен был отправлен вам на email после регистрации.
            </p>
          </div>
        </body>
        </html>
      `);
    }

    // Проверяем токен
    const verificationToken = await EmailVerificationToken.findOne({
      where: {
        token,
        expiresAt: { [Op.gt]: new Date() },
        usedAt: null
      },
      include: [User]
    });

    if (!verificationToken) {
      return res.status(400).send(`
        <html>
        <head><title>Ошибка</title></head>
        <body>
          <h2>Ошибка подтверждения email</h2>
          <p>Неверный или просроченный токен верификации.</p>
          <p><a href="/api/v1/auth/verify">Попробовать снова</a></p>
        </body>
        </html>
      `);
    }

    // Подтверждаем email
    verificationToken.User.isEmailVerified = true;
    await verificationToken.User.save();

    verificationToken.usedAt = new Date();
    await verificationToken.save();

    res.send(`
      <html>
      <head>
        <title>Email подтвержден</title>
        <style>
          body { font-family: Arial, sans-serif; text-align: center; margin: 50px; }
          .success { color: green; font-size: 24px; }
        </style>
      </head>
      <body>
        <div class="success">Email успешно подтвержден</div>
        <p>Ваш email <strong>${verificationToken.User.email}</strong> подтвержден.</p>
        <p>Теперь вы можете <a href="/">войти в систему</a>.</p>
      </body>
      </html>
    `);

  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).send('Ошибка при подтверждении email');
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

    const TWO_MINUTES = 2 * 60 * 1000;
    if (user.lastVerificationEmailSent && 
        new Date() - user.lastVerificationEmailSent < TWO_MINUTES) {
      return res.status(429).json({ 
        error: 'Подождите 2 минуты перед повторной отправкой',
        retryAfter: 120
      });
    }

    await EmailVerificationToken.update(
      { usedAt: new Date() },
      { where: { userId: user.id, usedAt: null } }
    );

    const verificationToken = await user.generateEmailVerificationToken();
    const verificationUrl = `${process.env.APP_URL}/api/v1/auth/verify?token=${verificationToken}`;
    
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
        to: email,
        subject: 'Подтверждение email (повторно)',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Подтверждение email</h2>
            <p>Для подтверждения вашего email перейдите по ссылке:</p>
            <div style="background: #f5f5f5; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <a href="${verificationUrl}" style="color: #fff; background: #28a745; padding: 10px 20px; text-decoration: none; border-radius: 3px; display: inline-block;">
                Подтвердить email
              </a>
            </div>
            <p>Или скопируйте ссылку в браузер:</p>
            <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
            <p>Токен для ручного ввода: <strong>${verificationToken}</strong></p>
            <p>Ссылка действительна 24 часа.</p>
          </div>
        `
      });
      console.log(`Resent verification email to ${email}`);
    } catch (emailError) {
      console.error('Failed to resend verification email:', emailError);
      return res.status(500).json({ error: 'Ошибка при отправке письма' });
    }

    await user.update({ lastVerificationEmailSent: new Date() });

    res.json({
      message: 'Письмо с подтверждением отправлено повторно'
    });

  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({ error: 'Ошибка при отправке письма' });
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
      
      if (!user.isEmailVerified) {
        return res.status(403).json({ 
          error: 'Требуется подтверждение email для обновления токенов' 
        });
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
        refreshToken: newRefreshToken,
        user: {
          id: user.id,
          name: user.name,
          email: user.email
        }
      });

    } catch (error) {
      console.error('Refresh token error:', error);
      res.status(500).json({ error: 'Ошибка при обновлении токенов' });
    }
  },

  // Выход из системы
  logout: async (req, res) => {
    try {
      const { refreshToken } = req.body;
      
      if (!refreshToken) {
        return res.status(400).json({ error: 'Refresh token обязателен' });
      }

      await RefreshToken.update(
        { isRevoked: true },
        { where: { token: refreshToken } }
      );

      res.json({ 
        message: 'Успешный выход из системы',
        logoutTime: new Date()
      });

    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ error: 'Ошибка при выходе' });
    }
  },

  // Массовый выход
  logoutAll: async (req, res) => {
    try {
      const userId = req.user.id;
      
      await RefreshToken.update(
        { isRevoked: true },
        { where: { userId } }
      );

      res.json({ 
        message: 'Выполнен выход со всех устройств'
      });

    } catch (error) {
      console.error('Logout all error:', error);
      res.status(500).json({ error: 'Ошибка при массовом выходе' });
    }
  },

  // Запрос восстановления пароля
  recoveryRequest: async (req, res) => {
    try {
      const { email } = req.body;
      const user = await User.findOne({ where: { email } });
      
      if (!user) {
        return res.json({ 
          message: 'Если email существует, инструкции по сбросу пароля будут отправлены' 
        });
      }
      
      if (user.isBlocked) {
        return res.status(403).json({ error: 'Аккаунт заблокирован' });
      }

      // Проверяем частоту запросов
      const FIVE_MINUTES = 5 * 60 * 1000;
      const lastResetRequest = await PasswordResetToken.findOne({
        where: {
          userId: user.id,
          createdAt: { [Op.gt]: new Date(Date.now() - FIVE_MINUTES) }
        }
      });

      if (lastResetRequest) {
        return res.status(429).json({
          error: 'Запрос на сброс пароля уже был отправлен. Проверьте email или повторите позже.',
          retryAfter: 300
        });
      }

      const resetToken = await user.generatePasswordResetToken();
      const resetUrl = `${process.env.APP_URL}/api/v1/reset-password?token=${resetToken}`;

      try {
        await transporter.sendMail({
          from: process.env.EMAIL_FROM,
          to: email,
          subject: 'Восстановление пароля',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #333;">Восстановление пароля</h2>
              <p>Вы запросили сброс пароля для аккаунта ${email}.</p>
              <p>Для сброса пароля перейдите по ссылке:</p>
              <div style="background: #f5f5f5; padding: 15px; margin: 20px 0; border-radius: 5px;">
                <a href="${resetUrl}" style="color: #fff; background: #dc3545; padding: 10px 20px; text-decoration: none; border-radius: 3px; display: inline-block;">
                  Сбросить пароль
                </a>
              </div>
              <p>Или скопируйте ссылку в браузер:</p>
              <p style="word-break: break-all; color: #666;">${resetUrl}</p>
              <p>Ссылка действительна 1 час.</p>
              <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
              <p style="font-size: 12px; color: #999;">Если вы не запрашивали сброс пароля, проигнорируйте это письмо.</p>
            </div>
          `
        });
        console.log(`Password reset email sent to ${email}`);
      } catch (emailError) {
        console.error('Failed to send password reset email:', emailError);
        return res.status(500).json({ error: 'Ошибка при отправке письма' });
      }

      res.json({
        message: 'Если email существует, инструкции по сбросу пароля будут отправлены',
        expiresIn: '1 час'
      });

    } catch (error) {
      console.error('Recovery request error:', error);
      res.status(500).json({ error: 'Ошибка при запросе восстановления пароля' });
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

      // Отправляем уведомление о смене пароля
      try {
        await transporter.sendMail({
          from: process.env.EMAIL_FROM,
          to: resetToken.User.email,
          subject: 'Пароль изменен',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #333;">Пароль успешно изменен</h2>
              <p>Ваш пароль был изменен ${new Date().toLocaleString('ru-RU')}.</p>
              <div style="background: #fff3cd; padding: 15px; margin: 20px 0; border-radius: 5px; border: 1px solid #ffeaa7;">
                <p style="margin: 0; color: #856404;">Если это были не вы, немедленно свяжитесь с поддержкой.</p>
              </div>
            </div>
          `
        });
      } catch (emailError) {
        console.error('Failed to send password change notification:', emailError);
      }

      // Отзываем все активные сессии пользователя
      await RefreshToken.update(
        { isRevoked: true },
        { where: { userId: resetToken.User.id } }
      );

      res.json({
        message: 'Пароль успешно изменен',
        passwordChanged: true,
        timestamp: new Date()
      });

    } catch (error) {
      console.error('Password reset error:', error);
      res.status(500).json({ error: 'Ошибка при сбросе пароля' });
    }
  }
};

module.exports = authController;