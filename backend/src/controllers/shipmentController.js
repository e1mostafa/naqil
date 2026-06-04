// src/controllers/shipmentController.js

const prisma = require('../config/database');
const { sendSuccess, sendError, sendPaginated } = require('../utils/response');
const { calculatePrice } = require('../services/pricingService');
const { notifyDriversNearRoute } = require('../services/notificationService');
const logger = require('../utils/logger');

// إنشاء شحنة جديدة
const createShipment = async (req, res) => {
  try {
    const {
      fromCity, fromAddress, fromLat, fromLng,
      toCity, toAddress, toLat, toLng,
      cargoType, cargoDesc, weightTon,
      isFragile = false, requiresCooling = false,
      notes, pickupDate,
    } = req.body;

    // حساب المسافة والسعر التقديري
    const { distanceKm, estimatedPrice } = await calculatePrice({
      fromCity, toCity, weightTon, cargoType, isFragile, requiresCooling,
    });

    const shipment = await prisma.shipment.create({
      data: {
        clientId: req.user.id,
        fromCity, fromAddress, fromLat, fromLng,
        toCity, toAddress, toLat, toLng,
        distanceKm,
        cargoType,
        cargoDesc,
        weightTon: parseFloat(weightTon),
        isFragile,
        requiresCooling,
        estimatedPrice,
        notes,
        pickupDate: pickupDate ? new Date(pickupDate) : null,
      },
      include: {
        client: { select: { name: true, phone: true } },
      },
    });

    // إشعار السائقين المتاحين على هذا الخط
    await notifyDriversNearRoute(shipment);

    sendSuccess(res, { shipment }, 'تم إنشاء طلب الشحنة — انتظر عروض الأسعار', 201);
  } catch (error) {
    logger.error('Create shipment error:', error);
    res.status(500).json({ success: false, message: 'خطأ في إنشاء الشحنة' });
  }
};

// شحنات العميل
const getMyShipments = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;

    const where = { clientId: req.user.id };
    if (status) where.status = status;

    const [shipments, total] = await Promise.all([
      prisma.shipment.findMany({
        where,
        include: {
          driver: {
            include: {
              user: { select: { name: true, phone: true, avatarUrl: true } },
            },
          },
          quotes: {
            where: { status: 'PENDING' },
            select: { id: true, amountEgp: true, driverId: true },
          },
          payment: { select: { status: true, method: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: parseInt(skip),
        take: parseInt(limit),
      }),
      prisma.shipment.count({ where }),
    ]);

    sendPaginated(res, shipments, total, page, limit);
  } catch (error) {
    logger.error('Get shipments error:', error);
    res.status(500).json({ success: false, message: 'خطأ في جلب الشحنات' });
  }
};

// تفاصيل شحنة
const getShipmentById = async (req, res) => {
  try {
    const shipment = await prisma.shipment.findUnique({
      where: { id: req.params.id },
      include: {
        client: { select: { name: true, phone: true, avatarUrl: true } },
        driver: {
          include: {
            user: { select: { name: true, phone: true, avatarUrl: true } },
          },
        },
        quotes: {
          include: {
            driver: {
              include: {
                user: { select: { name: true, avatarUrl: true } },
              },
            },
          },
          orderBy: { amountEgp: 'asc' },
        },
        payment: true,
        ratings: true,
        locations: {
          orderBy: { timestamp: 'desc' },
          take: 1,
        },
      },
    });

    if (!shipment) return sendError(res, 'الشحنة غير موجودة', 404);

    // التحقق من الصلاحية
    const isOwner = shipment.clientId === req.user.id;
    const isDriver = shipment.driver?.userId === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwner && !isDriver && !isAdmin) {
      return sendError(res, 'ليس لديك صلاحية لعرض هذه الشحنة', 403);
    }

    sendSuccess(res, { shipment });
  } catch (error) {
    logger.error('Get shipment error:', error);
    res.status(500).json({ success: false, message: 'خطأ في جلب الشحنة' });
  }
};

// إلغاء شحنة
const cancelShipment = async (req, res) => {
  try {
    const shipment = await prisma.shipment.findUnique({ where: { id: req.params.id } });

    if (!shipment) return sendError(res, 'الشحنة غير موجودة', 404);
    if (shipment.clientId !== req.user.id) return sendError(res, 'ليس لديك صلاحية', 403);

    const cancellableStatuses = ['PENDING', 'QUOTED'];
    if (!cancellableStatuses.includes(shipment.status)) {
      return sendError(res, 'لا يمكن إلغاء الشحنة في هذه المرحلة', 400);
    }

    const updated = await prisma.shipment.update({
      where: { id: req.params.id },
      data: { status: 'CANCELLED' },
    });

    sendSuccess(res, { shipment: updated }, 'تم إلغاء الشحنة');
  } catch (error) {
    logger.error('Cancel shipment error:', error);
    res.status(500).json({ success: false, message: 'خطأ في الإلغاء' });
  }
};

// طلبات الشحن المتاحة للسائق
const getAvailableShipments = async (req, res) => {
  try {
    const { fromCity, toCity, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const where = { status: 'PENDING' };
    if (fromCity) where.fromCity = fromCity;
    if (toCity) where.toCity = toCity;

    const [shipments, total] = await Promise.all([
      prisma.shipment.findMany({
        where,
        include: {
          client: { select: { name: true, avatarUrl: true } },
          _count: { select: { quotes: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: parseInt(skip),
        take: parseInt(limit),
      }),
      prisma.shipment.count({ where }),
    ]);

    sendPaginated(res, shipments, total, page, limit);
  } catch (error) {
    logger.error('Get available shipments error:', error);
    res.status(500).json({ success: false, message: 'خطأ في جلب الطلبات' });
  }
};

// تحديث حالة الشحنة (للسائق)
const updateShipmentStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const shipment = await prisma.shipment.findUnique({
      where: { id: req.params.id },
      include: { driver: true },
    });

    if (!shipment) return sendError(res, 'الشحنة غير موجودة', 404);
    if (shipment.driver?.userId !== req.user.id) {
      return sendError(res, 'ليس لديك صلاحية', 403);
    }

    const validTransitions = {
      DRIVER_ASSIGNED: ['PICKED_UP'],
      PICKED_UP: ['IN_TRANSIT'],
      IN_TRANSIT: ['DELIVERED'],
    };

    if (!validTransitions[shipment.status]?.includes(status)) {
      return sendError(res, 'لا يمكن الانتقال لهذه الحالة', 400);
    }

    const data = { status };
    if (status === 'DELIVERED') data.deliveredAt = new Date();

    const updated = await prisma.shipment.update({
      where: { id: req.params.id },
      data,
    });

    // إشعار العميل
    const { notifyUser } = require('../services/notificationService');
    const statusMessages = {
      PICKED_UP: '📦 تم استلام بضاعتك',
      IN_TRANSIT: '🚛 شحنتك في الطريق',
      DELIVERED: '✅ تم تسليم بضاعتك',
    };
    await notifyUser(shipment.clientId, statusMessages[status], shipment.id);

    sendSuccess(res, { shipment: updated }, 'تم تحديث حالة الشحنة');
  } catch (error) {
    logger.error('Update shipment status error:', error);
    res.status(500).json({ success: false, message: 'خطأ في التحديث' });
  }
};

module.exports = {
  createShipment,
  getMyShipments,
  getShipmentById,
  cancelShipment,
  getAvailableShipments,
  updateShipmentStatus,
};
