const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const EmailVerificationToken = sequelize.define("EmailVerificationToken", {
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
        tableName: 'email_verification_tokens',
        timestamps: true,
        underscored: false,
    });

    return EmailVerificationToken;
};