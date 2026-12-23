const express = require('express');
const router = express.Router();
const { authenticateToken, requireAdmin } = require('../middlewares/auth');
const requireEmailVerified = require('../middlewares/requireEmailVerified');
const adminController = require('../controllers/adminController');

router.get('/user', authenticateToken, requireEmailVerified, requireAdmin, adminController.getUsers);
router.get('/user/:userId', authenticateToken, requireEmailVerified, requireAdmin, adminController.getUser);
router.patch('/user/:userId', authenticateToken, requireEmailVerified, requireAdmin, adminController.updateUser);
router.delete('/user/:userId', authenticateToken, requireEmailVerified, requireAdmin, adminController.deleteUser);

router.get('/task', authenticateToken, requireEmailVerified, requireAdmin, adminController.getTasks);
router.get('/task/:taskId', authenticateToken, requireEmailVerified, requireAdmin, adminController.getTask);
router.get('/user/:userId/task', authenticateToken, requireEmailVerified, requireAdmin, adminController.getUserTasks);

module.exports = router;