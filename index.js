const express = require('express')
const cors = require('cors')
const { Department, User, sequelize } = require('./app/models');

const app = express()

var corOptions = {
    origin: 'https://localhost:8081'
}

app.use(cors(corOptions))
app.use(express.json())
app.use(express.urlencoded({extended: true}))

app.get('/',(req,res) =>{
    res.json({message: 'hello from api'})
})

const PORT = process.env.PORT || 8080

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
        console.error('Синхронизация завершилась неудачей ....', err.message);
        return;
    }

    try {
        await Department.create({ departmentName: 'адмнка', city: 'Омск' });
        await Department.create({ departmentName: 'Продажи',    city: 'Москва' });
        await Department.create({ departmentName: 'Маркетинг',  city: 'СПб' });
        await Department.create({ departmentName: 'HR',         city: 'New York' });
 
        await User.create({ name: 'John Doe', email: 'john@domain.com', departmentId: 2 });
        await User.create({ name: 'Jane Doe', email: 'jane@domain.com', departmentId: 3 });
        await User.create({ name: 'Ann Smith', email: 'ann@domain.com', departmentId: 1 });
        await User.create({ name: 'Tom Smith', email: 'tom@domain.com', departmentId: 4 });

        console.log('Запросы выполнены');
        
    } catch (error) {
        console.error('Запросы не выполнены ....', error.message);
    }
}

// Запускаем сервер после инициализации БД
initializeDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`server is running on port - ${PORT}`) // исправлена строка с шаблонным литералом
    })
}).catch(error => {
    console.error('Ошибка при инициализации:', error);
});