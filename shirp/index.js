// // const { Sequelize, User, Department} = require('./models');



// // (async () => {

// //     try {
// //         await sequelize.authenticate();
// //         console.log('Подключение к БД MySQL выполнено...');
// //     } catch (err) {
// //         console.error('Невозможно подключиться к БД MySQL:', err.message);
// //     }

// //     try {

// //         await sequelize.sync({ force: true });
// //         console.log('База данных синхронизирована...');

// //     } catch (err) {
// //         console.error('Синхронизация завершилась неудачей ....', err.message); 
// //     }

// //     try {

// //         await Department.create({ departmentName: 'Разработка', city: 'Омск' });
// //         await Department.create({ departmentName: 'Продажи',    city: 'Москва' });
// //         await Department.create({ departmentName: 'Маркетинг',  city: 'СПб' });
// //         await Department.create({ departmentName: 'HR',         city: 'New York' });
 
// //         await User.create({ name: 'John Doe', email: 'john@domain.com', departmentId: 2 });
// //         await User.create({ name: 'Jane Doe', email: 'jane@domain.com', departmentId: 3 });
// //         await User.create({ name: 'Ann Smith', email: 'ann@domain.com', departmentId: 1 });
// //         await User.create({ name: 'Tom Smith', email: 'tom@domain.com', departmentId: 4 });

// //         console.log('Запросы выполнены');
        
// //     } catch (error) {
        
// //         console.error('Запросы не выполнены ....', err.message);
// //     }

// // })();




// ****************************************************************************************


// // const express = require('express');
// // const cors = require('cors');
// // const { sequelize } = require('./app/models');

// // // Импорт роутов
// // const authRoutes = require('./app/routes/auth');
// // const meRoutes = require('./app/routes/me');
// // const adminRoutes = require('./app/routes/admin');

// // const app = express();

// // // Middleware
// // app.use(cors());
// // app.use(express.json());
// // app.use(express.urlencoded({ extended: true }));
// // app.use('/uploads', express.static('uploads'));

// // // Основной маршрут
// // app.get('/', (req, res) => {
// //     res.json({ message: 'hello from api' });
// // });

// // // Подключение роутов
// // app.use('/auth', authRoutes);
// // app.use('/me', meRoutes);
// // app.use('/admin', adminRoutes);

// // // ✅ ИСПРАВЛЕННАЯ обработка 404
// // app.use((req, res) => {
// //     res.status(404).json({ error: 'Маршрут не найден' });
// // });

// // // Глобальная обработка ошибок
// // app.use((error, req, res, next) => {
// //     console.error('Global error handler:', error);
// //     res.status(500).json({ error: 'Внутренняя ошибка сервера' });
// // });

// // const PORT = process.env.PORT || 8080;

// // // Инициализация базы данных и запуск сервера
// // async function initializeDatabase() {
// //     try {
// //         await sequelize.authenticate();
// //         console.log('Подключение к БД MySQL выполнено...');
// //     } catch (err) {
// //         console.error('Невозможно подключиться к БД MySQL:', err.message);
// //         return;
// //     }

// //     try {
// //         await sequelize.sync({ force: true });
// //         console.log('База данных синхронизирована...');
// //     } catch (err) {
// //         console.error('Синхронизация завершилась неудачей:', err.message);
// //         return;
// //     }

// //     try {
// //         const { User, Task } = require('./app/models');
        
// //         // Создаем тестового администратора
// //         await User.create({ 
// //             name: 'Admin User', 
// //             email: 'admin@domain.com', 
// //             passwordHash: 'admin123',
// //             role: 'admin',
// //             isEmailVerified: true
// //         });

// //         // Создаем обычных пользователей
// //         const user1 = await User.create({ 
// //             name: 'John Doe', 
// //             email: 'john@domain.com', 
// //             passwordHash: 'user123',
// //             role: 'user',
// //             isEmailVerified: true
// //         });

// //         // Создаем тестовые задачи
// //         await Task.create({
// //             title: 'Первая задача',
// //             description: 'Описание первой задачи',
// //             status: 'NEW',
// //             deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
// //             assigneeId: user1.id,
// //             createdById: user1.id
// //         });

// //         console.log('Тестовые данные созданы');
        
// //     } catch (error) {
// //         console.error('Ошибка при создании тестовых данных:', error.message);
// //     }
// // }

// // // Запускаем сервер после инициализации БД
// // initializeDatabase().then(() => {
// //     app.listen(PORT, () => {
// //         console.log(`Server is running on port ${PORT}`);
// //     });
// // }).catch(error => {
// //     console.error('Ошибка при инициализации:', error);
// // });