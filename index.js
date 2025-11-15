const express = require('express')
const cors = require('cors')
const { role, User, sequelize } = require('./app/models');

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
        const role1 = await role.create({ roleName: 'Администратор' });
        const role2 = await role.create({ roleName: 'Пользователь' });


 
        await User.create({ name: 'John Doe', email: 'john@domain.com', roleid: role1.id });
        await User.create({ name: 'Jane Doe', email: 'jane@domain.com', roleid: role2.id });
        await User.create({ name: 'Ann Smith', email: 'ann@domain.com', roleid: role1.id });
        await User.create({ name: 'Tom Smith', email: 'tom@domain.com', roleid: role1.id });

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