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

const role = sequelize.define("role", {
    roleName: DataTypes.STRING,
}, {
    tableName: 'roles',
    timestamps: true,
    underscored: false,
});

const User = sequelize.define("User", {
    name: DataTypes.STRING,
    email: DataTypes.STRING,
    roleid: {
        type: DataTypes.INTEGER,
        references: {
            model: role,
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
User.belongsTo(role, { foreignKey: 'roleid' });
role.hasMany(User, { foreignKey: 'roleid' });

module.exports = {
    sequelize,
    role,
    User
};