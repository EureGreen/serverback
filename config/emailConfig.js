const nodemailer = require('nodemailer');

// Выбираем сервис по домену email
const getService = (email) => {
  if (!email) return 'gmail';
  
  if (email.includes('gmail.com')) return 'gmail';
  if (email.includes('yandex.ru') || email.includes('ya.ru')) return 'yandex';
  if (email.includes('mail.ru')) return 'mail.ru';
  return 'gmail';
};

const user = process.env.EMAIL_USER;
const service = getService(user);

// Конфигурация для разных сервисов
const configs = {
  gmail: {
    service: 'gmail',
    auth: {
      user: user,
      pass: process.env.EMAIL_PASS
    }
  },
  yandex: {
    host: 'smtp.yandex.ru',
    port: 465,
    secure: true,
    auth: {
      user: user,
      pass: process.env.EMAIL_PASS
    }
  },
  'mail.ru': {
    host: 'smtp.mail.ru',
    port: 465,
    secure: true,
    auth: {
      user: user,
      pass: process.env.EMAIL_PASS
    }
  }
};

const transporter = nodemailer.createTransport(configs[service] || configs.gmail);

// Проверка подключения
transporter.verify((error, success) => {
  if (error) {
    console.error(' SMTP Connection Error:', error.message);
    console.log(' Using email:', user);
    console.log(' Using service:', service);
    
    if (service === 'gmail') {
      console.log('\nДля Gmail: То что использовал я');
      console.log('1. Включите двухфакторную аутентификацию');
      console.log('2. Создайте "Пароль приложений" на https://myaccount.google.com/apppasswords');
      console.log('3. Используйте 16-символьный пароль в .env без пробелов');
    }
  } else {
    console.log(` SMTP Connected (${service})`);
    console.log(` Sender: ${user}`);
  }
});

module.exports = transporter;


