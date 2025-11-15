const { Sequelize, DataTypes } = require('sequelize');

const sequelize = new Sequelize(
    'it422',
    'root',
    'REMOVED', {
        host: 'localhost',
        dialect: 'mysql',
        logging: false,
    }
);

const Department = sequelize.define("Department", {
    departmentName: DataTypes.STRING,
    city: DataTypes.STRING,
}, {
    tableName: 'departments',
    timestamps: true,
    underscored: false,
});

const User = sequelize.define("User", {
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

// Ассоциации
User.belongsTo(Department, { foreignKey: 'departmentId' });
Department.hasMany(User, { foreignKey: 'departmentId' });

module.exports = {
    sequelize,
    Department,
    User
};