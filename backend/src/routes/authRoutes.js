// src/routes/authRoutes.js

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validateMiddleware');
const { authenticate } = require('../middleware/authMiddleware');
const {
  register,
  login,
  refreshToken,
  verifyOtp,
  resendOtp,
  logout,
} = require('../controllers/authController');

// POST /api/auth/register
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('الاسم مطلوب').isLength({ min: 2, max: 100 }),
    body('phone')
      .trim()
      .notEmpty().withMessage('رقم الموبايل مطلوب')
      .matches(/^01[0-9]{9}$/).withMessage('رقم موبايل مصري غير صحيح'),
    body('password')
      .isLength({ min: 8 }).withMessage('كلمة المرور 8 أحرف على الأقل')
      .matches(/[A-Z]/).withMessage('يجب أن تحتوي على حرف كبير')
      .matches(/[0-9]/).withMessage('يجب أن تحتوي على رقم'),
    body('role').optional().isIn(['CLIENT', 'DRIVER']).withMessage('الدور غير صحيح'),
  ],
  validate,
  register
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('phone').trim().notEmpty().withMessage('رقم الموبايل مطلوب'),
    body('password').notEmpty().withMessage('كلمة المرور مطلوبة'),
  ],
  validate,
  login
);

// POST /api/auth/refresh
router.post(
  '/refresh',
  [body('refreshToken').notEmpty().withMessage('Refresh token مطلوب')],
  validate,
  refreshToken
);

// POST /api/auth/verify-otp
router.post(
  '/verify-otp',
  [
    body('phone').trim().notEmpty().withMessage('رقم الموبايل مطلوب'),
    body('code').trim().isLength({ min: 6, max: 6 }).withMessage('كود التحقق 6 أرقام'),
  ],
  validate,
  verifyOtp
);

// POST /api/auth/resend-otp
router.post(
  '/resend-otp',
  [body('phone').trim().notEmpty().withMessage('رقم الموبايل مطلوب')],
  validate,
  resendOtp
);

// POST /api/auth/logout
router.post('/logout', authenticate, logout);

module.exports = router;
