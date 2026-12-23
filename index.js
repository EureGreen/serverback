require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { sequelize } = require('./app/models');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');

// Импорт роутов
const apiRouter = require('./app/routes/router');

// Импорт обработчика ошибок
const errorHandler = require('./app/middlewares/errorHandler');

const app = express();

// Middleware
app.use(cors({
    origin: 'http://localhost:8081'
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

// Загружаем Swagger документацию
const swaggerDocument = YAML.load('./openapi.yaml');

// Основной маршрут
app.get('/', (req, res) => {
    res.json({ message: 'hello from api' });
});

// Подключение Swagger UI
app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Подключение роутов
app.use('/api/v1', apiRouter);

// 404 — после всех маршрутов, формат по ТЗ
app.use((req, res) => {
    res.status(404).json({ message: 'Маршрут не существует', errCode: 1 });
});

// Глобальная обработка ошибок — последним
app.use(errorHandler);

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
        const seedInitialData = require('./db/config/Seeds/CreateUser');
        await seedInitialData();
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