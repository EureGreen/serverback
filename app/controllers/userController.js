const { User } = require('../models');

const userController = {
    // Получить данные текущего пользователя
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

    // Обновить профиль текущего пользователя
    updateProfile: async (req, res) => {
        try {
            const { name, email } = req.body;
            const user = await User.findByPk(req.user.id);

            // Проверка уникальности email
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

    // Удалить профиль пользователя
    deleteProfile: async (req, res) => {
        try {
            const user = await User.findByPk(req.user.id);
            await user.destroy();
            
            res.json({ message: 'Профиль успешно удален' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Загрузить аватар
    uploadAvatar: async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({ error: 'Файл не загружен' });
            }

            const user = await User.findByPk(req.user.id);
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

    // Удалить аватар
    deleteAvatar: async (req, res) => {
        try {
            const user = await User.findByPk(req.user.id);
            await user.update({ avatarUrl: null });

            res.json({ message: 'Аватар успешно удален' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = userController;
