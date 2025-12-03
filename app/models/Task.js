const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const Task = sequelize.define("Task", {
        title: {
            type: DataTypes.STRING,
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        status: {
            type: DataTypes.ENUM('NEW', 'IN_PROGRESS', 'DONE', 'ARCHIVED'),
            defaultValue: 'NEW'
        },
        deadline: {
            type: DataTypes.DATE,
            allowNull: true
        },
        deletedAt: {
            type: DataTypes.DATE,
            allowNull: true
        }
    }, {
        tableName: 'tasks',
        timestamps: true,
        underscored: false,
        paranoid: true,
        deletedAt: 'deletedAt'
    });

    return Task;
};