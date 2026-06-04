// src/middleware/errorMiddleware.js

const logger = require('../utils/logger');

const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `المسار غير موجود: ${req.originalUrl}`,
  });
};

const errorHandler = (err, req, res, next) => {
  logger.error(`${err.name}: ${err.message}`, { stack: err.stack, path: req.path });

  // Prisma errors
  if (err.code === 'P2002') {
    const field = err.meta?.target?.[0] || 'قيمة';
    return res.status(409).json({
      success: false,
      message: `${field} مستخدم بالفعل`,
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'السجل غير موجود',
    });
  }

  // Validation errors
  if (err.name === 'ValidationError') {
    return res.status(422).json({
      success: false,
      message: 'بيانات غير صحيحة',
      errors: err.errors,
    });
  }

  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' && statusCode === 500
    ? 'حدث خطأ في السيرفر'
    : err.message;

  res.status(statusCode).json({ success: false, message });
};

module.exports = { notFound, errorHandler };
