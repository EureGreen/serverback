const requireEmailVerified = (req, res, next) => {
  // Проверяем, что пользователь подтвердил email
  if (!req.user.isEmailVerified) {
    return res.status(403).json({
      error: 'Требуется подтверждение email',
      code: 'EMAIL_VERIFICATION_REQUIRED',
      message: 'Для доступа к этому ресурсу подтвердите свой email'
    });
  }
  next();
};

module.exports = requireEmailVerified;