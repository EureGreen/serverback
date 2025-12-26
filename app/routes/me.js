const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/auth');
const { upload } = require('../middlewares/upload');
const userController = require('../controllers/userController');
const taskController = require('../controllers/taskController');

// Профиль пользователя
router.get('/', authenticateToken, userController.getProfile);
router.patch('/', authenticateToken, userController.updateProfile);
router.delete('/', authenticateToken, userController.deleteProfile);

// Аватар
router.post('/upload', authenticateToken, upload.single('avatar'), userController.uploadAvatar);
router.delete('/upload', authenticateToken, userController.deleteAvatar);

// Задачи
router.post('/task', authenticateToken, taskController.createTask);
router.get('/task', authenticateToken, taskController.getTasks);
router.get('/task/:taskId', authenticateToken, taskController.getTask);
router.patch('/task/:taskId', authenticateToken, taskController.updateTask);
router.delete('/task/:taskId', authenticateToken, taskController.deleteTask);

module.exports = router;