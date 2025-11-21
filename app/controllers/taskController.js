const { Task, User } = require('../models');
const { Op } = require('sequelize');

const taskController = {
    // Создать новую задачу
    createTask: async (req, res) => {
        try {
            const { title, description, status, deadline } = req.body;

            if (!title) {
                return res.status(400).json({ error: 'Название задачи обязательно' });
            }

            const task = await Task.create({
                title,
                description,
                status: status || 'NEW',
                deadline,
                assigneeId: req.user.id,
                createdById: req.user.id
            });

            res.status(201).json(task);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Получить список задач
    getTasks: async (req, res) => {
        try {
            const tasks = await Task.findAll({
                where: { 
                    [Op.or]: [
                        { assigneeId: req.user.id },
                        { createdById: req.user.id }
                    ]
                },
                include: [
                    { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
                    { model: User, as: 'createdBy', attributes: ['id', 'name', 'email'] }
                ],
                order: [['createdAt', 'DESC']],
                paranoid: true
            });

            res.json(tasks);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Получить задачу по ID
    getTask: async (req, res) => {
        try {
            const task = await Task.findOne({
                where: { 
                    id: req.params.taskId,
                    [Op.or]: [
                        { assigneeId: req.user.id },
                        { createdById: req.user.id }
                    ]
                },
                include: [
                    { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
                    { model: User, as: 'createdBy', attributes: ['id', 'name', 'email'] }
                ],
                paranoid: true
            });

            if (!task) {
                return res.status(404).json({ error: 'Задача не найдена' });
            }

            res.json(task);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Обновить задачу по ID
    updateTask: async (req, res) => {
        try {
            const task = await Task.findOne({
                where: { 
                    id: req.params.taskId,
                    [Op.or]: [
                        { assigneeId: req.user.id },
                        { createdById: req.user.id }
                    ]
                },
                paranoid: true
            });

            if (!task) {
                return res.status(404).json({ error: 'Задача не найдена' });
            }

            await task.update(req.body);

            res.json(task);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    },

    // Удалить задачу по ID (soft delete)
    deleteTask: async (req, res) => {
        try {
            const task = await Task.findOne({
                where: { 
                    id: req.params.taskId,
                    createdById: req.user.id
                },
                paranoid: true
            });

            if (!task) {
                return res.status(404).json({ error: 'Задача не найдена' });
            }

            await task.destroy();

            res.json({ message: 'Задача успешно удалена' });
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    }
};

module.exports = taskController;