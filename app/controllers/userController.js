const { User } = require('../models');
const { deleteUserAvatar } = require('../middlewares/upload');

const userController = {
    getProfile: async (req, res) => {
        try {
            const user = await User.findByPk(req.user.id, {
                attributes: { exclude: ['passwordHash'] }
            });
            res.json(user);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    updateProfile: async (req, res) => {
        try {
            const { name, email } = req.body;
            const user = await User.findByPk(req.user.id);

            if (email && email !== user.email) {
                const existingUser = await User.findOne({ where: { email } });
                if (existingUser) {
                    return res.status(400).json({ error: 'Email уже используется' });
                }
            }

            await user.update({ name, email });

            const updatedUser = await User.findByPk(req.user.id, {
                attributes: { exclude: ['passwordHash'] }
            });

            res.json(updatedUser);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

        deleteProfile: async (req, res) => {
        try {
            const user = await User.findByPk(req.user.id);
            
            // Получаем URL аватара ДО удаления пользователя
            const avatarUrl = user.avatarUrl;
            
            // Удаляем пользователя из БД
            await user.destroy();
            
            // Удаляем файл аватара
            if (avatarUrl) {
                deleteUserAvatar(avatarUrl);
            }
            
            res.json({ message: 'Профиль успешно удален' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Загрузить аватар (удаляет старый)
    uploadAvatar: async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({ error: 'Файл не загружен' });
            }

            const user = await User.findByPk(req.user.id);
            
            // Удаляем старый аватар если есть
            if (user.avatarUrl) {
                deleteUserAvatar(user.avatarUrl);
            }
            
            const avatarUrl = `/uploads/${req.file.filename}`;
            await user.update({ avatarUrl });

            res.json({ 
                message: 'Аватар успешно загружен',
                avatarUrl
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Удалить аватар (удаляет файл и очищает БД)
    deleteAvatar: async (req, res) => {
        try {
            const user = await User.findByPk(req.user.id);
            
            if (!user.avatarUrl) {
                return res.json({ 
                    message: 'Аватара не было',
                    avatarUrl: null
                });
            }
            
            // Сохраняем URL перед очисткой
            const oldAvatarUrl = user.avatarUrl;
            
            // Очищаем поле в БД
            await user.update({ avatarUrl: null });
            
            // Удаляем файл с диска
            const deleted = deleteUserAvatar(oldAvatarUrl);
            
            res.json({ 
                message: deleted ? 'Аватар успешно удален' : 'Аватар удален из БД, но файл не найден',
                avatarUrl: null
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = userController;