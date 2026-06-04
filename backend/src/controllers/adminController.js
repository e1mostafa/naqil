// src/controllers/adminController.js

const prisma = require('../config/database');
const { sendSuccess, sendError, sendPaginated } = require('../utils/response');
const logger = require('../utils/logger');

// لوحة التحكم — إحصائيات عامة
const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers, totalDrivers, activeDrivers,
      totalShipments, activeShipments, deliveredToday,
      pendingVerification,
      revenueResult,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'CLIENT' } }),
      prisma.driver.count(),
      prisma.driver.count({ where: { status: 'ACTIVE' } }),
      prisma.shipment.count(),
      prisma.shipment.count({ where: { status: { in: ['ACCEPTED', 'DRIVER_ASSIGNED', 'PICKED_UP', 'IN_TRANSIT'] } } }),
      prisma.shipment.count({
        where: {
          status: 'DELIVERED',
          deliveredAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        },
      }),
      prisma.driver.count({ where: { status: 'PENDING_VERIFICATION' } }),
      prisma.payment.aggregate({
        where: { status: 'PAID' },
        _sum: { commissionEgp: true, amountEgp: true },
      }),
    ]);

    sendSuccess(res, {
      users: { total: totalUsers },
      drivers: { total: totalDrivers, active: activeDrivers, pendingVerification },
      shipments: { total: totalShipments, active: activeShipments, deliveredToday },
      revenue: {
        totalRevenue: revenueResult._sum.amountEgp || 0,
        platformCommission: revenueResult._sum.commissionEgp || 0,
      },
    });
  } catch (error) {
    logger.error('Dashboard stats error:', error);
    res.status(500).json({ success: false, message: 'خطأ في جلب الإحصائيات' });
  }
};

// إدارة السائقين
const getDrivers = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;
    const where = {};
    if (status) where.status = status;

    const [drivers, total] = await Promise.all([
      prisma.driver.findMany({
        where,
        include: {
          user: { select: { name: true, phone: true, email: true, createdAt: true } },
          _count: { select: { shipments: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: parseInt(skip),
        take: parseInt(limit),
      }),
      prisma.driver.count({ where }),
    ]);

    sendPaginated(res, drivers, total, page, limit);
  } catch (error) {
    logger.error('Get drivers error:', error);
    res.status(500).json({ success: false, message: 'خطأ في جلب السائقين' });
  }
};

// تفعيل / تعليق سائق
const updateDriverStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION'];

    if (!allowedStatuses.includes(status)) {
      return sendError(res, 'حالة غير صحيحة', 400);
    }

    const driver = await prisma.driver.update({
      where: { id: req.params.id },
      data: { status },
      include: { user: { select: { name: true, phone: true } } },
    });

    sendSuccess(res, { driver }, `تم تحديث حالة السائق إلى: ${status}`);
  } catch (error) {
    logger.error('Update driver status error:', error);
    if (error.code === 'P2025') return sendError(res, 'السائق غير موجود', 404);
    res.status(500).json({ success: false, message: 'خطأ في التحديث' });
  }
};

// جميع الشحنات
const getAllShipments = async (req, res) => {
  try {
    const { status, fromCity, toCity, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;
    const where = {};
    if (status) where.status = status;
    if (fromCity) where.fromCity = fromCity;
    if (toCity) where.toCity = toCity;

    const [shipments, total] = await Promise.all([
      prisma.shipment.findMany({
        where,
        include: {
          client: { select: { name: true, phone: true } },
          driver: { include: { user: { select: { name: true, phone: true } } } },
          payment: { select: { status: true, amountEgp: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: parseInt(skip),
        take: parseInt(limit),
      }),
      prisma.shipment.count({ where }),
    ]);

    sendPaginated(res, shipments, total, page, limit);
  } catch (error) {
    logger.error('Get all shipments error:', error);
    res.status(500).json({ success: false, message: 'خطأ في جلب الشحنات' });
  }
};

module.exports = { getDashboardStats, getDrivers, updateDriverStatus, getAllShipments };
