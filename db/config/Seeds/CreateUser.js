const { User, Task } = require('../../../app/models');

async function seedInitialData() {
    try {
        console.log('Создание тестовых данных...');
        
        // Создаем тестового администратора
        const admin = await User.create({ 
            name: 'Admin User', 
            email: 'admin@domain.com', 
            passwordHash: 'admin123',
            role: 'admin',
            isEmailVerified: true
        });

        // Создаем обычного пользователя
        const user1 = await User.create({ 
            name: 'John Doe', 
            email: 'john@domain.com', 
            passwordHash: 'user123',
            role: 'user',
            isEmailVerified: true
        });

        // Создаем тестовую задачу
        await Task.create({
            title: 'Первая задача',
            description: 'Описание первой задачи',
            status: 'NEW',
            deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            assigneeId: user1.id,
            createdById: user1.id
        });

        console.log('Тестовые данные созданы');
        console.log('Администратор:', admin.email, 'пароль: admin123');
        console.log('Пользователь:', user1.email, 'пароль: user123');
        
        return { admin, user1 };
        
    } catch (error) {
        console.error('Ошибка при создании тестовых данных:', error.message);
        throw error;
    }
}

module.exports = seedInitialData;