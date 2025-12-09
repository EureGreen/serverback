const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
const fs = require('fs');

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
     process.env.DB_PASSWORD, {
        host: process.env.DB_HOST,
        dialect: 'mysql',
        logging: false,
    }
);

const db = {};

// Автоматическая загрузка всех моделей из текущей папки
fs.readdirSync(__dirname)
    .filter(file => {
        return (
            file.indexOf('.') !== 0 &&
            file !== 'index.js' &&
            file.slice(-3) === '.js'
        );
    })
    .forEach(file => {
        const model = require(path.join(__dirname, file))(sequelize, DataTypes);
        db[model.name] = model;
    });

// Установка ассоциаций
Object.keys(db).forEach(modelName => {
    if (db[modelName].associate) {
        db[modelName].associate(db);
    }
});

// Ручная установка ассоциаций (после загрузки всех моделей)
db.User.hasMany(db.Task, { foreignKey: 'assigneeId', as: 'assignedTasks' });
db.User.hasMany(db.Task, { foreignKey: 'createdById', as: 'createdTasks' });
db.Task.belongsTo(db.User, { foreignKey: 'assigneeId', as: 'assignee' });
db.Task.belongsTo(db.User, { foreignKey: 'createdById', as: 'createdBy' });

db.User.hasMany(db.RefreshToken, { foreignKey: 'userId' });
db.RefreshToken.belongsTo(db.User, { foreignKey: 'userId' });

db.User.hasMany(db.EmailVerificationToken, { foreignKey: 'userId' });
db.EmailVerificationToken.belongsTo(db.User, { foreignKey: 'userId' });

db.User.hasMany(db.PasswordResetToken, { foreignKey: 'userId' });
db.PasswordResetToken.belongsTo(db.User, { foreignKey: 'userId' });

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
