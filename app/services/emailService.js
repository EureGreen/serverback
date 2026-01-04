// app/services/emailService.js
const nodemailer = require('nodemailer');

class EmailService {
    constructor() {
        this.transporter = nodemailer.createTransport({
            service: process.env.EMAIL_SERVICE || 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD
            }
        });
        
        // Простой in-memory rate limiter для повторных отправок
        this.rateLimitCache = new Map();
    }

    // Проверка rate limit (простая версия без внешних зависимостей)
    async checkRateLimit(userId) {
        const key = `email_${userId}`;
        const now = Date.now();
        const oneHour = 60 * 60 * 1000;
        
        if (this.rateLimitCache.has(key)) {
            const { count, timestamp } = this.rateLimitCache.get(key);
            
            // Если прошло больше часа, сбрасываем счетчик
            if (now - timestamp > oneHour) {
                this.rateLimitCache.set(key, { count: 1, timestamp: now });
                return { allowed: true, remaining: 2 };
            }
            
            // Если больше 3 попыток за час
            if (count >= 3) {
                const retryAfter = Math.ceil((timestamp + oneHour - now) / 1000);
                return { 
                    allowed: false, 
                    retryAfter,
                    message: `Слишком много запросов. Попробуйте через ${Math.ceil(retryAfter / 60)} минут`
                };
            }
            
            this.rateLimitCache.set(key, { count: count + 1, timestamp });
            return { allowed: true, remaining: 3 - (count + 1) };
        }
        
        this.rateLimitCache.set(key, { count: 1, timestamp: now });
        return { allowed: true, remaining: 2 };
    }

    // Отправка письма подтверждения
    async sendVerificationEmail(user, token, isResend = false) {
        try {
            // Проверка rate limit только для повторных отправок
            if (isResend) {
                const rateLimit = await this.checkRateLimit(user.id);
                if (!rateLimit.allowed) {
                    return { 
                        success: false, 
                        error: rateLimit.message,
                        retryAfter: rateLimit.retryAfter
                    };
                }
            }

            const verificationUrl = `${process.env.BASE_URL || 'http://localhost:3000'}/api/auth/verify?token=${token}`;
            
            const mailOptions = {
                from: `"${process.env.APP_NAME || 'Приложение'}" <${process.env.EMAIL_USER}>`,
                to: user.email,
                subject: isResend ? 'Повторное письмо подтверждения' : 'Подтверждение Email',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2>${isResend ? 'Повторное письмо подтверждения' : 'Добро пожаловать!'}</h2>
                        <p>Привет, ${user.name}!</p>
                        <p>${isResend ? 'Вы запросили повторную отправку письма подтверждения.' : 'Спасибо за регистрацию!'}</p>
                        <p>Для завершения регистрации подтвердите ваш email:</p>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${verificationUrl}" 
                               style="background-color: #4CAF50; color: white; padding: 12px 24px; 
                                      text-decoration: none; border-radius: 5px; font-weight: bold;">
                                Подтвердить Email
                            </a>
                        </div>
                        <p>Или скопируйте ссылку в браузер:</p>
                        <p style="word-break: break-all; color: #666; background: #f5f5f5; padding: 10px;">
                            ${verificationUrl}
                        </p>
                        <p><strong>Ссылка действительна 24 часа.</strong></p>
                        ${isResend ? '<p>Это повторное письмо. Если вы уже подтвердили email, проигнорируйте его.</p>' : ''}
                        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                        <p style="color: #999; font-size: 12px;">
                            Если вы не регистрировались, проигнорируйте это письмо.
                        </p>
                    </div>
                `
            };

            const info = await this.transporter.sendMail(mailOptions);
            console.log(`Email sent to ${user.email}: ${info.messageId}`);
            
            return { success: true, messageId: info.messageId };
        } catch (error) {
            console.error(`Failed to send email to ${user.email}:`, error);
            return { success: false, error: error.message };
        }
    }

    // Отправка письма сброса пароля
    async sendPasswordResetEmail(user, token) {
        try {
            const resetUrl = `${process.env.BASE_URL || 'http://localhost:3000'}/reset-password?token=${token}`;
            
            const mailOptions = {
                from: `"${process.env.APP_NAME || 'Приложение'}" <${process.env.EMAIL_USER}>`,
                to: user.email,
                subject: 'Восстановление пароля',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2>Восстановление пароля</h2>
                        <p>Привет, ${user.name}!</p>
                        <p>Мы получили запрос на сброс пароля для вашего аккаунта.</p>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${resetUrl}" 
                               style="background-color: #2196F3; color: white; padding: 12px 24px; 
                                      text-decoration: none; border-radius: 5px; font-weight: bold;">
                                Сбросить пароль
                            </a>
                        </div>
                        <p>Или скопируйте ссылку в браузер:</p>
                        <p style="word-break: break-all; color: #666; background: #f5f5f5; padding: 10px;">
                            ${resetUrl}
                        </p>
                        <p><strong>Ссылка действительна 1 час.</strong></p>
                        <p style="color: #f44336; font-weight: bold;">
                            ⚠️ Если вы не запрашивали сброс пароля, проигнорируйте это письмо!
                        </p>
                    </div>
                `
            };

            const info = await this.transporter.sendMail(mailOptions);
            console.log(`Password reset email sent to ${user.email}: ${info.messageId}`);
            
            return { success: true, messageId: info.messageId };
        } catch (error) {
            console.error(`Failed to send reset email to ${user.email}:`, error);
            return { success: false, error: error.message };
        }
    }

    // Уведомление об изменении пароля
    async sendPasswordChangedNotification(user) {
        try {
            const mailOptions = {
                from: `"${process.env.APP_NAME || 'Приложение'}" <${process.env.EMAIL_USER}>`,
                to: user.email,
                subject: 'Пароль изменен',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2>Пароль изменен</h2>
                        <p>Привет, ${user.name}!</p>
                        <p>Пароль для вашего аккаунта был успешно изменен.</p>
                        <p><strong>Дата изменения:</strong> ${new Date().toLocaleString()}</p>
                        <p style="color: #f44336; font-weight: bold;">
                            ⚠️ Если это были не вы, немедленно свяжитесь с поддержкой!
                        </p>
                        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                        <p style="color: #999; font-size: 12px;">
                            Это автоматическое уведомление. Пожалуйста, не отвечайте на это письмо.
                        </p>
                    </div>
                `
            };

            const info = await this.transporter.sendMail(mailOptions);
            console.log(`Password change notification sent to ${user.email}: ${info.messageId}`);
            
            return { success: true, messageId: info.messageId };
        } catch (error) {
            console.error(`Failed to send notification to ${user.email}:`, error);
            return { success: false, error: error.message };
        }
    }

    // Приветственное письмо после подтверждения
    async sendWelcomeEmail(user) {
        try {
            const mailOptions = {
                from: `"${process.env.APP_NAME || 'Приложение'}" <${process.env.EMAIL_USER}>`,
                to: user.email,
                subject: 'Добро пожаловать!',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2>Добро пожаловать, ${user.name}!</h2>
                        <p>Ваш email успешно подтвержден.</p>
                        <p>Теперь вы можете пользоваться всеми функциями приложения.</p>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${process.env.BASE_URL || 'http://localhost:3000'}/dashboard" 
                               style="background-color: #4CAF50; color: white; padding: 12px 24px; 
                                      text-decoration: none; border-radius: 5px; font-weight: bold;">
                                Перейти в приложение
                            </a>
                        </div>
                        <p>Спасибо, что выбрали нас!</p>
                    </div>
                `
            };

            const info = await this.transporter.sendMail(mailOptions);
            console.log(`Welcome email sent to ${user.email}: ${info.messageId}`);
            
            return { success: true, messageId: info.messageId };
        } catch (error) {
            console.error(`Failed to send welcome email to ${user.email}:`, error);
            return { success: false, error: error.message };
        }
    }

    // Очистка старых записей rate limit (вызывать периодически)
    cleanupRateLimit() {
        const now = Date.now();
        const oneHour = 60 * 60 * 1000;
        
        for (const [key, value] of this.rateLimitCache.entries()) {
            if (now - value.timestamp > oneHour) {
                this.rateLimitCache.delete(key);
            }
        }
    }
}

// Экспортируем синглтон
module.exports = new EmailService();