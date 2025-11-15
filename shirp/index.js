const { Sequelize, User, Department} = require('./models');



(async () => {

    try {
        await sequelize.authenticate();
        console.log('Подключение к БД MySQL выполнено...');
    } catch (err) {
        console.error('Невозможно подключиться к БД MySQL:', err.message);
    }

    try {

        await sequelize.sync({ force: true });
        console.log('База данных синхронизирована...');

    } catch (err) {
        console.error('Синхронизация завершилась неудачей ....', err.message); 
    }

    try {

        await Department.create({ departmentName: 'Разработка', city: 'Омск' });
        await Department.create({ departmentName: 'Продажи',    city: 'Москва' });
        await Department.create({ departmentName: 'Маркетинг',  city: 'СПб' });
        await Department.create({ departmentName: 'HR',         city: 'New York' });
 
        await User.create({ name: 'John Doe', email: 'john@domain.com', departmentId: 2 });
        await User.create({ name: 'Jane Doe', email: 'jane@domain.com', departmentId: 3 });
        await User.create({ name: 'Ann Smith', email: 'ann@domain.com', departmentId: 1 });
        await User.create({ name: 'Tom Smith', email: 'tom@domain.com', departmentId: 4 });

        console.log('Запросы выполнены');
        
    } catch (error) {
        
        console.error('Запросы не выполнены ....', err.message);
    }

})();