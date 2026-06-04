// src/middleware/authMiddleware.js

const { verifyAccessToken } = require('../utils/jwt');
const { sendError } = require('../utils/response');
const prisma = require('../config/database');

// التحقق من صحة الـ JWT
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 'يجب تسجيل الدخول أولًا', 401);
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    // التأكد من وجود المستخدم
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        name: true,
        phone: true,
        role: true,
        isActive: true,
        isVerified: true,
      },
    });

    if (!user) {
      return sendError(res, 'المستخدم غير موجود', 401);
    }

    if (!user.isActive) {
      return sendError(res, 'الحساب معلق، تواصل مع الدعم', 403);
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return sendError(res, 'انتهت صلاحية الجلسة، سجل دخولك مجددًا', 401);
    }
    return sendError(res, 'رمز المصادقة غير صحيح', 401);
  }
};

// التحقق من الصلاحيات
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return sendError(res, 'ليس لديك صلاحية للوصول', 403);
    }
    next();
  };
};

// التحقق من أن المستخدم محقق هويته
const requireVerified = (req, res, next) => {
  if (!req.user.isVerified) {
    return sendError(res, 'يجب التحقق من رقم موبايلك أولًا', 403);
  }
  next();
};

module.exports = { authenticate, authorize, requireVerified };
