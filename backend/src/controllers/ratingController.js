// src/controllers/ratingController.js

const prisma = require('../config/database');
const { sendSuccess, sendError } = require('../utils/response');
const logger = require('../utils/logger');

const submitRating = async (req, res) => {
  try {
    const { shipmentId, score, comment } = req.body;

    if (score < 1 || score > 5) {
      return sendError(res, 'التقييم يجب أن يكون بين 1 و 5', 400);
    }

    const shipment = await prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: { driver: true },
    });

    if (!shipment) return sendError(res, 'الشحنة غير موجودة', 404);
    if (shipment.status !== 'DELIVERED') {
      return sendError(res, 'يمكن التقييم فقط بعد التسليم', 400);
    }

    // التحقق من صلاحية المقيِّم
    const isClient = shipment.clientId === req.user.id;
    const isDriver = shipment.driver?.userId === req.user.id;

    if (!isClient && !isDriver) {
      return sendError(res, 'ليس لديك صلاحية لتقييم هذه الشحنة', 403);
    }

    const rateeId = isClient ? shipment.driver.userId : shipment.clientId;

    const rating = await prisma.rating.upsert({
      where: { shipmentId_raterId: { shipmentId, raterId: req.user.id } },
      create: { shipmentId, raterId: req.user.id, rateeId, score: parseInt(score), comment },
      update: { score: parseInt(score), comment },
    });

    // تحديث متوسط تقييم السائق
    if (isClient && shipment.driverId) {
      const avg = await prisma.rating.aggregate({
        where: { rateeId: shipment.driver.userId },
        _avg: { score: true },
      });

      await prisma.driver.update({
        where: { id: shipment.driverId },
        data: { rating: Math.round((avg._avg.score || 0) * 10) / 10 },
      });
    }

    sendSuccess(res, { rating }, 'شكرًا على تقييمك!');
  } catch (error) {
    logger.error('Submit rating error:', error);
    res.status(500).json({ success: false, message: 'خطأ في إرسال التقييم' });
  }
};

module.exports = { submitRating };
