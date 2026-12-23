const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/auth');
const requireEmailVerified = require('../middlewares/requireEmailVerified');
const { upload } = require('../middlewares/upload');
const userController = require('../controllers/userController');
const taskController = require('../controllers/taskController');

router.get('/', authenticateToken, userController.getProfile);
router.patch('/', authenticateToken, requireEmailVerified, userController.updateProfile);
router.delete('/', authenticateToken, requireEmailVerified, userController.deleteProfile);

router.post('/upload', authenticateToken, requireEmailVerified, upload.single('avatar'), userController.uploadAvatar);
router.delete('/upload', authenticateToken, requireEmailVerified, userController.deleteAvatar);

router.post('/task', authenticateToken, requireEmailVerified, taskController.createTask);
router.get('/task', authenticateToken, requireEmailVerified, taskController.getTasks);
router.get('/task/:taskId', authenticateToken, requireEmailVerified, taskController.getTask);
router.patch('/task/:taskId', authenticateToken, requireEmailVerified, taskController.updateTask);
router.delete('/task/:taskId', authenticateToken, requireEmailVerified, taskController.deleteTask);

module.exports = router;