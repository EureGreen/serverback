const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const PasswordResetToken = sequelize.define("PasswordResetToken", {
        tokenHash: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true
        },
        expiresAt: {
            type: DataTypes.DATE,
            allowNull: false
        },
        usedAt: {
            type: DataTypes.DATE,
            allowNull: true
        }
    }, {
        tableName: 'password_reset_tokens',
        timestamps: true,
        underscored: false,
    });

    return PasswordResetToken;
};