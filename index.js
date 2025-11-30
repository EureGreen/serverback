const express = require('express');
const cors = require('cors');
const { sequelize } = require('./app/models');

// Импорт роутов
const authRoutes = require('./app/routes/auth');
const meRoutes = require('./app/routes/me');
const adminRoutes = require('./app/routes/admin');

const app = express();

// Middleware
app.use(cors({
    origin: 'http://localhost:8081'
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

// Основной маршрут
app.get('/', (req, res) => {
    res.json({ message: 'hello from api' });
});

// Подключение роутов
app.use('/auth', authRoutes);
app.use('/me', meRoutes);
app.use('/admin', adminRoutes);

// ✅ ИСПРАВЛЕНО: убрали '*' 
app.use((req, res) => {
    res.status(404).json({ error: 'Маршрут не найден' });
});

// Глобальная обработка ошибок
app.use((error, req, res, next) => {
    console.error('Global error handler:', error);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

const PORT = process.env.PORT || 8080;

// Инициализация базы данных и запуск сервера
async function initializeDatabase() {
    try {
        await sequelize.authenticate();
        console.log('Подключение к БД MySQL выполнено...');
    } catch (err) {
        console.error('Невозможно подключиться к БД MySQL:', err.message);
        return;
    }


    try {
        await sequelize.sync({ force: true });
        console.log('База данных синхронизирована...');
    } catch (err) {
        console.error('Синхронизация завершилась неудачей:', err.message);
        return;
    }

    try {
        const { User, Task } = require('./app/models');
        
        // Создаем тестового администратора
        await User.create({ 
            name: 'Admin User', 
            email: 'admin@domain.com', 
            passwordHash: 'admin123',
            role: 'admin',
            isEmailVerified: true
        });

        // Создаем обычных пользователей
        const user1 = await User.create({ 
            name: 'John Doe', 
            email: 'john@domain.com', 
            passwordHash: 'user123',
            role: 'user',
            isEmailVerified: true
        });

        // Создаем тестовые задачи
        await Task.create({
            title: 'Первая задача',
            description: 'Описание первой задачи',
            status: 'NEW',
            deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            assigneeId: user1.id,
            createdById: user1.id
        });

        console.log('Тестовые данные созданы');
        
    } catch (error) {
        console.error('Ошибка при создании тестовых данных:', error.message);
    }
}

// Запускаем сервер после инициализации БД
initializeDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}).catch(error => {
    console.error('Ошибка при инициализации:', error);
});