const { User, Task } = require('../models');
const { Op } = require('sequelize');

const adminController = {
    // Получить список всех пользователей
    getUsers: async (req, res) => {
        try {
            const users = await User.findAll({
                attributes: { exclude: ['passwordHash'] },
                order: [['createdAt', 'DESC']]
            });

            res.json(users);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Получить данные пользователя по ID
    getUser: async (req, res) => {
        try {
            const user = await User.findByPk(req.params.userId, {
                attributes: { exclude: ['passwordHash'] }
            });

            if (!user) {
                return res.status(404).json({ error: 'Пользователь не найден' });
            }

            res.json(user);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Блокировка/разблокировка пользователя
    updateUser: async (req, res) => {
        try {
            const { isBlocked } = req.body;
            const user = await User.findByPk(req.params.userId);

            if (!user) {
                return res.status(404).json({ error: 'Пользователь не найден' });
            }

            await user.update({ isBlocked });

            res.json({ 
                message: `Пользователь ${isBlocked ? 'заблокирован' : 'разблокирован'}`,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    isBlocked: user.isBlocked
                }
            });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Удалить пользователя по ID
    deleteUser: async (req, res) => {
        try {
            const user = await User.findByPk(req.params.userId);
            
            if (!user) {
                return res.status(404).json({ error: 'Пользователь не найден' });
            }

            await user.destroy();
            
            res.json({ message: 'Пользователь успешно удален' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Получить список всех задач
    getTasks: async (req, res) => {
        try {
            const tasks = await Task.findAll({
                include: [
                    { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
                    { model: User, as: 'createdBy', attributes: ['id', 'name', 'email'] }
                ],
                order: [['createdAt', 'DESC']],
                paranoid: false
            });

            res.json(tasks);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Получить задачу по ID
    getTask: async (req, res) => {
        try {
            const task = await Task.findByPk(req.params.taskId, {
                include: [
                    { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
                    { model: User, as: 'createdBy', attributes: ['id', 'name', 'email'] }
                ],
                paranoid: false
            });

            if (!task) {
                return res.status(404).json({ error: 'Задача не найдена' });
            }

            res.json(task);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Получить задачи конкретного пользователя
    getUserTasks: async (req, res) => {
        try {
            const tasks = await Task.findAll({
                where: { 
                    [Op.or]: [
                        { assigneeId: req.params.userId },
                        { createdById: req.params.userId }
                    ]
                },
                include: [
                    { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
                    { model: User, as: 'createdBy', attributes: ['id', 'name', 'email'] }
                ],
                order: [['createdAt', 'DESC']],
                paranoid: false
            });

            res.json(tasks);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = adminController;