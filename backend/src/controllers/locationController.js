// src/controllers/locationController.js

const prisma = require('../config/database');
const { sendSuccess, sendError } = require('../utils/response');
const { getRedis } = require('../config/redis');
const { getIO } = require('../services/socketService');
const logger = require('../utils/logger');

// السائق يرسل موقعه الحالي
const updateDriverLocation = async (req, res) => {
  try {
    const { lat, lng, shipmentId, speed } = req.body;

    const driver = await prisma.driver.findUnique({
      where: { userId: req.user.id },
    });

    if (!driver) return sendError(res, 'ملف السائق غير موجود', 404);

    // تحديث الموقع في قاعدة البيانات
    await prisma.driver.update({
      where: { id: driver.id },
      data: {
        currentLat: parseFloat(lat),
        currentLng: parseFloat(lng),
        lastLocationUpdate: new Date(),
      },
    });

    // حفظ في Redis للوصول السريع
    const redis = getRedis();
    await redis.setex(
      `driver_location:${driver.id}`,
      300, // 5 دقائق
      JSON.stringify({ lat, lng, speed, timestamp: new Date().toISOString() })
    );

    // إذا كان في شحنة نشطة، احفظ مسار الشحنة وابث للعميل
    if (shipmentId) {
      await prisma.shipmentLocation.create({
        data: {
          shipmentId,
          lat: parseFloat(lat),
          lng: parseFloat(lng),
          speed: speed ? parseFloat(speed) : null,
        },
      });

      // بث الموقع للعميل عبر Socket.io
      const io = getIO();
      io.to(`shipment:${shipmentId}`).emit('driver_location', {
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        speed,
        timestamp: new Date().toISOString(),
      });
    }

    res.json({ success: true });
  } catch (error) {
    logger.error('Update location error:', error);
    res.status(500).json({ success: false, message: 'خطأ في تحديث الموقع' });
  }
};

// جلب موقع السائق (للعميل)
const getDriverLocation = async (req, res) => {
  try {
    const { shipmentId } = req.params;

    const shipment = await prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: { driver: true },
    });

    if (!shipment) return sendError(res, 'الشحنة غير موجودة', 404);
    if (shipment.clientId !== req.user.id) return sendError(res, 'ليس لديك صلاحية', 403);

    if (!shipment.driverId) return sendError(res, 'لم يتم تعيين سائق بعد', 404);

    // محاولة Redis أولًا للسرعة
    const redis = getRedis();
    const cached = await redis.get(`driver_location:${shipment.driverId}`);

    if (cached) {
      return sendSuccess(res, { location: JSON.parse(cached) });
    }

    // fallback من قاعدة البيانات
    const driver = await prisma.driver.findUnique({
      where: { id: shipment.driverId },
      select: { currentLat: true, currentLng: true, lastLocationUpdate: true },
    });

    sendSuccess(res, {
      location: {
        lat: driver.currentLat,
        lng: driver.currentLng,
        timestamp: driver.lastLocationUpdate,
      },
    });
  } catch (error) {
    logger.error('Get driver location error:', error);
    res.status(500).json({ success: false, message: 'خطأ في جلب الموقع' });
  }
};

module.exports = { updateDriverLocation, getDriverLocation };
