// app/routes/router.js
const express = require('express');
const router = express.Router();

// Импорт всех роутеров
const authRoutes = require('./auth');
const meRoutes = require('./me');
const adminRoutes = require('./admin');

// Подключение с префиксом /api/v1
router.use('/auth', authRoutes);      
router.use('/me', meRoutes);          
router.use('/admin', adminRoutes);    

module.exports = router;