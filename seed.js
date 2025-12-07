const { sequelize } = require('./app/models');

async function runSeed() {
    try {
        // Проверяем подключение к БД
        await sequelize.authenticate();
        console.log('Подключение к базе данных установлено');
        
        // Синхронизируем модели (создаем таблицы если их нет)
        await sequelize.sync({ force: false });
        console.log('Модели синхронизированы');
        
        // Запускаем засев данных 
        const seedFunction = require('./app/seeds/CreateUser');
        await seedFunction();
        
        console.log('Засев данных завершен успешно');
        process.exit(0);
    } catch (error) {
        console.error('Ошибка при засеве данных:', error.message);
        process.exit(1);
    }
}

runSeed();