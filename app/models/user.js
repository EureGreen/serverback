const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Department = require('./department');

const User = sequelize.define(
    "User", {
    name: DataTypes.STRING,
    email: DataTypes.STRING,
    departmentId: {
        type: DataTypes.INTEGER,
        references: {
            model: Department,
            key: 'id',
        },
        onDelete: 'CASCADE', 
        onUpdate: 'CASCADE',
    }
}, {
    tableName: 'users',
    timestamps: true,
    underscored: false,
});

// Определяем ассоциации
User.belongsTo(Department, { foreignKey: 'departmentId' });
Department.hasMany(User, { foreignKey: 'departmentId' });

module.exports = User;