// src/controllers/driverController.js

const prisma = require('../config/database');
const { sendSuccess, sendError } = require('../utils/response');
const logger = require('../utils/logger');

// إنشاء/تحديث ملف السائق
const upsertDriverProfile = async (req, res) => {
  try {
    const {
      licenseNumber, nationalId, vehicleType,
      vehiclePlate, vehicleModel, vehicleYear, vehicleCapacityTon,
    } = req.body;

    const driver = await prisma.driver.upsert({
      where: { userId: req.user.id },
      create: {
        userId: req.user.id,
        licenseNumber, nationalId, vehicleType,
        vehiclePlate, vehicleModel,
        vehicleYear: vehicleYear ? parseInt(vehicleYear) : null,
        vehicleCapacityTon: parseFloat(vehicleCapacityTon) || 1.0,
        status: 'PENDING_VERIFICATION',
      },
      update: {
        vehicleType, vehicleModel,
        vehicleYear: vehicleYear ? parseInt(vehicleYear) : null,
        vehicleCapacityTon: parseFloat(vehicleCapacityTon) || 1.0,
      },
    });

    sendSuccess(res, { driver }, 'تم حفظ بيانات السائق — في انتظار التحقق من الوثائق');
  } catch (error) {
    logger.error('Upsert driver profile error:', error);
    if (error.code === 'P2002') {
      return sendError(res, 'رقم الرخصة أو لوحة السيارة مسجلة بالفعل', 409);
    }
    res.status(500).json({ success: false, message: 'خطأ في حفظ البيانات' });
  }
};

// ملف السائق الخاص
const getMyDriverProfile = async (req, res) => {
  try {
    const driver = await prisma.driver.findUnique({
      where: { userId: req.user.id },
      include: {
        user: { select: { name: true, phone: true, email: true, avatarUrl: true } },
        _count: { select: { shipments: true } },
      },
    });

    if (!driver) return sendError(res, 'ملف السائق غير موجود', 404);

    // إحصائيات الأرباح
    const earnings = await prisma.payment.aggregate({
      where: {
        shipment: { driverId: driver.id },
        status: 'PAID',
      },
      _sum: { driverEarning: true },
    });

    sendSuccess(res, {
      driver,
      totalEarnings: earnings._sum.driverEarning || 0,
    });
  } catch (error) {
    logger.error('Get driver profile error:', error);
    res.status(500).json({ success: false, message: 'خطأ في جلب الملف' });
  }
};

// تحديث حالة السائق (أونلاين/أوفلاين)
const updateDriverStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['ACTIVE', 'OFFLINE'];

    if (!allowedStatuses.includes(status)) {
      return sendError(res, 'حالة غير صحيحة', 400);
    }

    const driver = await prisma.driver.findUnique({ where: { userId: req.user.id } });
    if (!driver) return sendError(res, 'ملف السائق غير موجود', 404);

    if (driver.status === 'PENDING_VERIFICATION') {
      return sendError(res, 'في انتظار تفعيل الحساب من الإدارة', 403);
    }

    if (driver.status === 'SUSPENDED') {
      return sendError(res, 'الحساب موقف، تواصل مع الدعم', 403);
    }

    await prisma.driver.update({
      where: { userId: req.user.id },
      data: { status },
    });

    sendSuccess(res, { status }, status === 'ACTIVE' ? 'أنت الآن متاح لاستقبال الطلبات' : 'تم الذهاب أوفلاين');
  } catch (error) {
    logger.error('Update driver status error:', error);
    res.status(500).json({ success: false, message: 'خطأ في تحديث الحالة' });
  }
};

// شحنات السائق
const getDriverShipments = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const driver = await prisma.driver.findUnique({ where: { userId: req.user.id } });
    if (!driver) return sendError(res, 'ملف السائق غير موجود', 404);

    const skip = (page - 1) * limit;
    const where = { driverId: driver.id };
    if (status) where.status = status;

    const [shipments, total] = await Promise.all([
      prisma.shipment.findMany({
        where,
        include: {
          client: { select: { name: true, phone: true } },
          payment: { select: { status: true, driverEarning: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: parseInt(skip),
        take: parseInt(limit),
      }),
      prisma.shipment.count({ where }),
    ]);

    const response = {
      shipments,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
      },
    };

    sendSuccess(res, response);
  } catch (error) {
    logger.error('Get driver shipments error:', error);
    res.status(500).json({ success: false, message: 'خطأ في جلب الشحنات' });
  }
};

module.exports = {
  upsertDriverProfile,
  getMyDriverProfile,
  updateDriverStatus,
  getDriverShipments,
};
