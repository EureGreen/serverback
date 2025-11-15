const Department = require('./Department');
const User = require('./User');

// Экспортируем все модели
module.exports = {
    Department,
    User,
    sequelize: require('../config/database')
};