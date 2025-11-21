const { Sequelize, DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

const sequelize = new Sequelize(
    'it422',
    'root',
    'REMOVED', {
        host: 'localhost',
        dialect: 'mysql',
        logging: false,
    }
);


// Модель User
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

// Модель Task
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
    paranoid: true, // для soft delete
    deletedAt: 'deletedAt'
});

// Модель RefreshToken
const RefreshToken = sequelize.define("RefreshToken", {
    token: {
        type: DataTypes.STRING,
        allowNull: false
    },
    expiresAt: {
        type: DataTypes.DATE,
        allowNull: false
    },
    isRevoked: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    }
}, {
    tableName: 'refresh_tokens',
    timestamps: true,
    underscored: false,
});

// Модель EmailVerificationToken
const EmailVerificationToken = sequelize.define("EmailVerificationToken", {
    token: {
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

// Модель PasswordResetToken
const PasswordResetToken = sequelize.define("PasswordResetToken", {
    token: {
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

// Хеширование пароля перед сохранением
User.beforeCreate(async (user) => {
    user.passwordHash = await bcrypt.hash(user.passwordHash, 10);
});

User.beforeUpdate(async (user) => {
    if (user.changed('passwordHash')) {
        user.passwordHash = await bcrypt.hash(user.passwordHash, 10);
    }
});

// Методы экземпляра User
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
        { expiresIn: '15m' } // Access token на 15 минут
    );
};

User.prototype.generateRefreshToken = async function() {
    const jwt = require('jsonwebtoken');
    const crypto = require('crypto');
    
    // Генерируем refresh token
    const refreshToken = crypto.randomBytes(40).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 дней
    
    // Сохраняем в базу
    await RefreshToken.create({
        token: refreshToken,
        expiresAt,
        userId: this.id
    });
    
    return refreshToken;
};

// Статические методы для работы с токенами
User.findByRefreshToken = async function(token) {
    const { Op } = require('sequelize');
    
    const refreshToken = await RefreshToken.findOne({
        where: {
            token,
            expiresAt: { [Op.gt]: new Date() },
            isRevoked: false
        },
        include: [User]
    });
    
    return refreshToken ? refreshToken.User : null;
};

// Методы для верификации email
User.prototype.generateEmailVerificationToken = async function() {
    const crypto = require('crypto');
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 часа
    
    await EmailVerificationToken.create({
        token,
        expiresAt,
        userId: this.id
    });
    
    return token;
};

// Методы для сброса пароля
User.prototype.generatePasswordResetToken = async function() {
    const crypto = require('crypto');
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 час
    
    await PasswordResetToken.create({
        token,
        expiresAt,
        userId: this.id
    });
    
    return token;
};

// Ассоциации
User.hasMany(Task, { foreignKey: 'assigneeId', as: 'assignedTasks' });
User.hasMany(Task, { foreignKey: 'createdById', as: 'createdTasks' });
Task.belongsTo(User, { foreignKey: 'assigneeId', as: 'assignee' });
Task.belongsTo(User, { foreignKey: 'createdById', as: 'createdBy' });

User.hasMany(RefreshToken, { foreignKey: 'userId' });
RefreshToken.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(EmailVerificationToken, { foreignKey: 'userId' });
EmailVerificationToken.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(PasswordResetToken, { foreignKey: 'userId' });
PasswordResetToken.belongsTo(User, { foreignKey: 'userId' });

module.exports = {
    sequelize,
    User,
    Task,
    RefreshToken,
    EmailVerificationToken,
    PasswordResetToken
};