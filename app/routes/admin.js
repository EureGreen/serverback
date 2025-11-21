const express = require('express');
const router = express.Router();
const { authenticateToken, requireAdmin } = require('../middlewares/auth');
const adminController = require('../controllers/adminController');

// Пользователи
router.get('/user', authenticateToken, requireAdmin, adminController.getUsers);
router.get('/user/:userId', authenticateToken, requireAdmin, adminController.getUser);
router.patch('/user/:userId', authenticateToken, requireAdmin, adminController.updateUser);
router.delete('/user/:userId', authenticateToken, requireAdmin, adminController.deleteUser);

// Задачи
router.get('/task', authenticateToken, requireAdmin, adminController.getTasks);
router.get('/task/:taskId', authenticateToken, requireAdmin, adminController.getTask);
router.get('/user/:userId/task', authenticateToken, requireAdmin, adminController.getUserTasks);

module.exports = router;