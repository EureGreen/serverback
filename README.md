 Web Programming Exam API
RESTful API для системы управления задачами с аутентификацией, подтверждением email и ролевой моделью (пользователь/администратор).

 Быстрый старт
Предварительные требования
Node.js (v18 или выше)

MySQL (v8.0 или выше)

npm или yarn

Git

Установка
Клонировать репозиторий

bash
git clone https://github.com/EureGreen/serverback.git
cd serverback
Установить зависимости

bash
npm install
Настроить переменные окружения

bash
cp .env.example .env
# Отредактируйте .env файл под свои параметры
Создать базу данных

bash
# В MySQL создайте базу данных
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS it422;"
Запустить приложение

bash
# Режим разработки
npm run dev

# Продакшен режим
npm start
Приложение будет доступно по адресу: http://localhost:3000
Swagger документация: http://localhost:3000/api/v1/docs

 Технологии
Node.js - среда выполнения

Express.js - веб-фреймворк

Sequelize - ORM для работы с БД

MySQL - база данных

JWT - аутентификация

Nodemailer - отправка email

Swagger - документация API


env
# База данных
DB_NAME=it422
DB_USER=root
DB_PASSWORD=your_password
DB_HOST=127.0.0.1
DB_PORT=3306

# Приложение
PORT=3000
NODE_ENV=development
APP_URL=http://localhost:3000

# JWT
JWT_SECRET=your-super-secret-key
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Email (для nodemailer)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=noreply@yourapp.com
DISABLE_EMAIL=false  # true для отключения отправки email
 Команды
Управление проектом

npm start           # Запуск в продакшен режиме
npm run dev         # Запуск в режиме разработки (с nodemon)
Только засеять данные в существующую БД:
npm run seed
Полный сброс БД (удалить все и создать заново) + засев:
npm run reset

 API Endpoints
Аутентификация (/api/v1/auth)
Метод	Endpoint	Описание	Доступ
POST	/signup	Регистрация нового пользователя	Публичный
POST	/signin	Вход в систему	Публичный
GET	/verify	Подтверждение email по ссылке	Публичный
POST	/verify	Подтверждение email (альтернативный)	Публичный
POST	/verify/resend	Повторная отправка письма подтверждения	Публичный
POST	/refresh	Обновление JWT токенов	Публичный
POST	/logout	Выход из системы	Требуется JWT
POST	/logout/all	Выход со всех устройств	Требуется JWT
POST	/recovery/request	Запрос восстановления пароля	Публичный
POST	/recovery/reset	Сброс пароля по токену	Публичный
Профиль пользователя (/api/v1/me)
Метод	Endpoint	Описание	Доступ
GET	/	Получить профиль текущего пользователя	Требуется JWT
PATCH	/	Обновить профиль	Требуется JWT
DELETE	/	Удалить аккаунт	Требуется JWT
POST	/upload	Загрузить аватар	Требуется JWT
DELETE	/upload	Удалить аватар	Требуется JWT
Задачи (/api/v1/me/task)
Метод	Endpoint	Описание	Доступ
GET	/	Получить все задачи пользователя	Требуется JWT
POST	/	Создать новую задачу	Требуется JWT
GET	/:taskId	Получить задачу по ID	Требуется JWT
PATCH	/:taskId	Обновить задачу	Требуется JWT
DELETE	/:taskId	Удалить задачу	Требуется JWT
Административные (/api/v1/admin)
Метод	Endpoint	Описание	Доступ
GET	/user	Получить всех пользователей	Admin
GET	/user/:userId	Получить пользователя по ID	Admin
PATCH	/user/:userId	Обновить пользователя	Admin
DELETE	/user/:userId	Удалить пользователя	Admin
GET	/task	Получить все задачи	Admin
GET	/task/:taskId	Получить задачу по ID	Admin
GET	/user/:userId/task	Получить задачи пользователя	Admin
 Модели данных
User (Пользователь)
json
{
  "id": 1,
  "name": "Иван Иванов",
  "email": "user@example.com",
  "role": "user | admin",
  "avatarUrl": "/uploads/avatar.jpg",
  "isEmailVerified": true,
  "isBlocked": false,
  "createdAt": "2024-01-01T00:00:00.000Z"
}
Task (Задача)
json
{
  "id": 1,
  "title": "Завершить проект",
  "description": "Описание задачи",
  "status": "NEW | IN_PROGRESS | COMPLETED | CANCELLED",
  "deadline": "2024-12-31T23:59:59.000Z",
  "assigneeId": 2,
  "createdById": 1,
  "createdAt": "2024-01-01T00:00:00.000Z"
}

