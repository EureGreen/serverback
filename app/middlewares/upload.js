const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Функция для удаления файла аватара
const deleteUserAvatar = (avatarUrl) => {
    if (!avatarUrl) {
        console.log(' Нет avatarUrl для удаления');
        return false;
    }
    
    try {
        // Извлекаем имя файла из URL
        // Пример: "/uploads/avatar_1_123456789.jpg" → "avatar_1_123456789.jpg"
        const filename = path.basename(avatarUrl);
        
        // ДВА варианта пути 
        const possiblePaths = [
            `uploads/${filename}`,                    // Относительно корня проекта
            path.join(__dirname, '..', 'uploads', filename), // Для middleware
            path.join(__dirname, '..', '..', 'uploads', filename) // Если middleware в app/middlewares/
        ];
        
        console.log('🔍 Ищем файл для удаления:');
        console.log('   avatarUrl:', avatarUrl);
        console.log('   filename:', filename);
        
        for (const filePath of possiblePaths) {
            console.log(`   Проверяем путь: ${filePath}`);
            console.log(`   Существует? ${fs.existsSync(filePath)}`);
            
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
                console.log(` Файл удален: ${filePath}`);
                return true;
            }
        }
        
        console.log('    Файл не найден ни по одному пути');
        console.log('   Текущая рабочая директория:', process.cwd());
        console.log('   Директория __dirname:', __dirname);
        
        return false;
        
    } catch (error) {
        console.error('  Ошибка при удалении файла:', error.message);
        return false;
    }
};

// Настройка multer (без изменений)
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = 'uploads';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const userId = req.user ? req.user.id : 'unknown';
        const timestamp = Date.now();
        const random = Math.round(Math.random() * 1E9);
        const extension = path.extname(file.originalname).toLowerCase();
        const filename = `avatar_${userId}_${timestamp}_${random}${extension}`;
        cb(null, filename);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Только файлы изображений (jpeg, jpg, png, gif, webp)'), false);
    }
};

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    },
    fileFilter: fileFilter
});

module.exports = { upload, deleteUserAvatar };