// src/controllers/quoteController.js

const prisma = require('../config/database');
const { sendSuccess, sendError } = require('../utils/response');
const { notifyUser } = require('../services/notificationService');
const logger = require('../utils/logger');

// السائق يرسل عرض سعر
const submitQuote = async (req, res) => {
  try {
    const { shipmentId, amountEgp, notes } = req.body;

    // التحقق من أن المستخدم سائق نشط
    const driver = await prisma.driver.findUnique({
      where: { userId: req.user.id },
    });

    if (!driver || driver.status !== 'ACTIVE') {
      return sendError(res, 'حسابك كسائق غير مفعل', 403);
    }

    const shipment = await prisma.shipment.findUnique({
      where: { id: shipmentId },
    });

    if (!shipment) return sendError(res, 'الشحنة غير موجودة', 404);
    if (shipment.status !== 'PENDING') {
      return sendError(res, 'الشحنة لا تقبل عروضًا حاليًا', 400);
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 ساعة

    const quote = await prisma.priceQuote.upsert({
      where: { shipmentId_driverId: { shipmentId, driverId: driver.id } },
      create: { shipmentId, driverId: driver.id, amountEgp: parseFloat(amountEgp), notes, expiresAt },
      update: { amountEgp: parseFloat(amountEgp), notes, expiresAt, status: 'PENDING' },
      include: { driver: { include: { user: { select: { name: true } } } } },
    });

    // تحديث حالة الشحنة
    await prisma.shipment.update({
      where: { id: shipmentId },
      data: { status: 'QUOTED' },
    });

    // إشعار العميل
    await notifyUser(
      shipment.clientId,
      `💰 عرض سعر جديد: ${amountEgp} جنيه من ${quote.driver.user.name}`,
      shipmentId
    );

    sendSuccess(res, { quote }, 'تم إرسال عرض السعر', 201);
  } catch (error) {
    logger.error('Submit quote error:', error);
    res.status(500).json({ success: false, message: 'خطأ في إرسال العرض' });
  }
};

// العميل يقبل عرض سعر
const acceptQuote = async (req, res) => {
  try {
    const quote = await prisma.priceQuote.findUnique({
      where: { id: req.params.id },
      include: {
        shipment: true,
        driver: { include: { user: true } },
      },
    });

    if (!quote) return sendError(res, 'العرض غير موجود', 404);
    if (quote.shipment.clientId !== req.user.id) {
      return sendError(res, 'ليس لديك صلاحية', 403);
    }
    if (quote.status !== 'PENDING' || quote.expiresAt < new Date()) {
      return sendError(res, 'العرض منتهي أو مقبول مسبقًا', 400);
    }

    await prisma.$transaction([
      // قبول هذا العرض
      prisma.priceQuote.update({
        where: { id: quote.id },
        data: { status: 'ACCEPTED' },
      }),
      // رفض باقي العروض
      prisma.priceQuote.updateMany({
        where: { shipmentId: quote.shipmentId, id: { not: quote.id } },
        data: { status: 'REJECTED' },
      }),
      // تحديث الشحنة
      prisma.shipment.update({
        where: { id: quote.shipmentId },
        data: {
          driverId: quote.driverId,
          finalPrice: quote.amountEgp,
          status: 'DRIVER_ASSIGNED',
        },
      }),
      // تحديث حالة السائق
      prisma.driver.update({
        where: { id: quote.driverId },
        data: { status: 'BUSY' },
      }),
    ]);

    // إشعار السائق
    await notifyUser(
      quote.driver.userId,
      `🎉 تم قبول عرضك! شحنة من ${quote.shipment.fromCity} إلى ${quote.shipment.toCity}`,
      quote.shipmentId
    );

    sendSuccess(res, null, 'تم قبول العرض — تواصل مع السائق لتنسيق الاستلام');
  } catch (error) {
    logger.error('Accept quote error:', error);
    res.status(500).json({ success: false, message: 'خطأ في قبول العرض' });
  }
};

module.exports = { submitQuote, acceptQuote };
