// src/middleware/validateMiddleware.js

const { validationResult } = require('express-validator');
const { sendError } = require('../utils/response');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map(e => ({
      field: e.path,
      message: e.msg,
    }));
    return sendError(res, 'بيانات غير صحيحة', 422, formatted);
  }
  next();
};

module.exports = { validate };
