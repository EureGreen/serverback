require('dotenv').config();
const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Middleware для проверки JWT
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Токен доступа отсутствует' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        const user = await User.findByPk(decoded.id);
        
        if (!user || user.isBlocked) {
            return res.status(403).json({ error: 'Пользователь заблокирован или не найден' });
        }
        
        req.user = user;
        next();
    } catch (error) {
        return res.status(403).json({ error: 'Неверный токен' });
    }
};

// Middleware для проверки роли администратора
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Требуются права администратора' });
    }
    next();
};
module.exports = {
    authenticateToken,
    requireAdmin
};
