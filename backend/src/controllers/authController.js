// src/controllers/authController.js

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const prisma = require('../config/database');
const { generateTokenPair, verifyRefreshToken } = require('../utils/jwt');
const { sendSuccess, sendError } = require('../utils/response');
const { cache } = require('../config/redis');
const logger = require('../utils/logger');

// =============================================
// تسجيل مستخدم جديد
// =============================================
const register = async (req, res) => {
  try {
    const { name, phone, password, role = 'CLIENT' } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { phone } });
    if (existingUser) {
      return sendError(res, 'رقم الموبايل مسجل بالفعل', 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        phone,
        passwordHash,
        role: role === 'DRIVER' ? 'DRIVER' : 'CLIENT',
      },
      select: { id: true, name: true, phone: true, role: true },
    });

    // إرسال OTP للتحقق
    await sendOtpToPhone(phone, user.id);

    sendSuccess(res, { user }, 'تم إنشاء الحساب — أدخل كود التحقق المرسل', 201);
  } catch (error) {
    logger.error('Register error:', error);
    res.status(500).json({ success: false, message: 'خطأ في إنشاء الحساب' });
  }
};

// =============================================
// تسجيل الدخول
// =============================================
const login = async (req, res) => {
  try {
    const { phone, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { phone },
      include: { driver: true },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return sendError(res, 'رقم الموبايل أو كلمة المرور غير صحيحة', 401);
    }

    if (!user.isActive) {
      return sendError(res, 'الحساب محظور، تواصل مع الدعم', 403);
    }

    const { accessToken, refreshToken } = generateTokenPair(user);

    // حفظ Refresh Token في قاعدة البيانات
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    sendSuccess(res, {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        isVerified: user.isVerified,
        driverStatus: user.driver?.status || null,
      },
    }, 'تم تسجيل الدخول بنجاح');
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ success: false, message: 'خطأ في تسجيل الدخول' });
  }
};

// =============================================
// تجديد الـ Access Token
// =============================================
const refreshToken = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return sendError(res, 'Refresh token مطلوب', 400);

    const decoded = verifyRefreshToken(token);

    const storedToken = await prisma.refreshToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!storedToken || storedToken.expiresAt < new Date()) {
      return sendError(res, 'الجلسة منتهية، سجل دخولك مجددًا', 401);
    }

    // حذف القديم وإنشاء جديد
    await prisma.refreshToken.delete({ where: { token } });
    const { accessToken, refreshToken: newRefreshToken } = generateTokenPair(storedToken.user);

    await prisma.refreshToken.create({
      data: {
        userId: storedToken.userId,
        token: newRefreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    sendSuccess(res, { accessToken, refreshToken: newRefreshToken });
  } catch (error) {
    sendError(res, 'Refresh token غير صحيح', 401);
  }
};

// =============================================
// التحقق من OTP
// =============================================
const verifyOtp = async (req, res) => {
  try {
    const { phone, code } = req.body;

    const otp = await prisma.otpCode.findFirst({
      where: {
        phone,
        code,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) {
      return sendError(res, 'كود التحقق غير صحيح أو منتهي', 400);
    }

    await prisma.$transaction([
      prisma.otpCode.update({ where: { id: otp.id }, data: { used: true } }),
      prisma.user.update({ where: { id: otp.userId }, data: { isVerified: true } }),
    ]);

    sendSuccess(res, null, 'تم التحقق من رقم الموبايل بنجاح');
  } catch (error) {
    logger.error('OTP verify error:', error);
    res.status(500).json({ success: false, message: 'خطأ في التحقق' });
  }
};

// =============================================
// إعادة إرسال OTP
// =============================================
const resendOtp = async (req, res) => {
  try {
    const { phone } = req.body;

    // Rate limit: مرة واحدة كل دقيقتين
    const cacheKey = `otp_limit:${phone}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return sendError(res, 'انتظر دقيقتين قبل إعادة الإرسال', 429);
    }

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) return sendError(res, 'رقم الموبايل غير مسجل', 404);

    await sendOtpToPhone(phone, user.id);
    await cache.set(cacheKey, true, 120);

    sendSuccess(res, null, 'تم إرسال كود التحقق');
  } catch (error) {
    logger.error('Resend OTP error:', error);
    res.status(500).json({ success: false, message: 'خطأ في إرسال الكود' });
  }
};

// =============================================
// تسجيل الخروج
// =============================================
const logout = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;
    if (token) {
      await prisma.refreshToken.deleteMany({ where: { token } });
    }
    sendSuccess(res, null, 'تم تسجيل الخروج');
  } catch (error) {
    sendSuccess(res, null, 'تم تسجيل الخروج');
  }
};

// =============================================
// Helper: إرسال OTP
// =============================================
const sendOtpToPhone = async (phone, userId) => {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 دقائق

  await prisma.otpCode.create({
    data: { userId, phone, code, expiresAt },
  });

  // في الإنتاج: أرسل عبر Twilio
  if (process.env.NODE_ENV === 'development') {
    logger.info(`📱 OTP لـ ${phone}: ${code}`);
  } else {
    // await twilioClient.messages.create({ body: `كود ناقل: ${code}`, to: phone, from: process.env.TWILIO_PHONE_NUMBER });
  }
};

module.exports = { register, login, refreshToken, verifyOtp, resendOtp, logout };
