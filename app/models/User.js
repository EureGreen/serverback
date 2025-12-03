const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

module.exports = (sequelize) => {
    const User = sequelize.define("User", {
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
            validate: {
                isEmail: true
            }
        },
        passwordHash: {
            type: DataTypes.STRING,
            allowNull: false
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false
        },
        role: {
            type: DataTypes.ENUM('user', 'admin'),
            defaultValue: 'user'
        },
        avatarUrl: {
            type: DataTypes.STRING,
            allowNull: true
        },
        isEmailVerified: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        isBlocked: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        }
    }, {
        tableName: 'users',
        timestamps: true,
        underscored: false,
    });

    // Хеширование пароля перед сохранением
    User.beforeCreate(async (user) => {
        user.passwordHash = await bcrypt.hash(user.passwordHash, 10);
    });

    User.beforeUpdate(async (user) => {
        if (user.changed('passwordHash')) {
            user.passwordHash = await bcrypt.hash(user.passwordHash, 10);
        }
    });

    // Методы экземпляра
    User.prototype.comparePassword = async function(candidatePassword) {
        return await bcrypt.compare(candidatePassword, this.passwordHash);
    };

    User.prototype.generateAuthToken = function() {
        const jwt = require('jsonwebtoken');
        return jwt.sign(
            { 
                id: this.id, 
                email: this.email, 
                role: this.role,
                name: this.name 
            },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '15m' }
        );
    };

    User.prototype.generateRefreshToken = async function() {
        const refreshToken = crypto.randomBytes(40).toString('hex');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        
        await sequelize.models.RefreshToken.create({
            token: refreshToken,
            expiresAt,
            userId: this.id
        });
        
        return refreshToken;
    };

    // Статические методы
    User.findByRefreshToken = async function(token) {
        const { Op } = require('sequelize');
        
        const refreshToken = await sequelize.models.RefreshToken.findOne({
            where: {
                token,
                expiresAt: { [Op.gt]: new Date() },
                isRevoked: false
            },
            include: [this]
        });
        
        return refreshToken ? refreshToken.User : null;
    };

    User.prototype.generateEmailVerificationToken = async function() {
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
        
        await sequelize.models.EmailVerificationToken.create({
            token,
            expiresAt,
            userId: this.id
        });
        
        return token;
    };

    User.prototype.generatePasswordResetToken = async function() {
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 1 * 60 * 60 * 1000);
        
        await sequelize.models.PasswordResetToken.create({
            token,
            expiresAt,
            userId: this.id
        });
        
        return token;
    };

    return User;
};