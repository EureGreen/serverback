module.exports = (err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({
        message: err.message || 'Внутренняя ошибка сервера',
        errCode: err.errCode || 0
    });
};