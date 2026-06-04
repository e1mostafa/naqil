// src/routes/adminRoutes.js

const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validateMiddleware');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const {
  getDashboardStats,
  getDrivers,
  updateDriverStatus,
  getAllShipments,
} = require('../controllers/adminController');

// كل routes الأدمن محمية بـ ADMIN role
router.use(authenticate, authorize('ADMIN'));

// GET /api/admin/dashboard — إحصائيات لوحة التحكم
router.get('/dashboard', getDashboardStats);

// GET /api/admin/drivers — قائمة السائقين مع فلترة
router.get('/drivers', getDrivers);

// PATCH /api/admin/drivers/:id/status — تفعيل / تعليق سائق
router.patch(
  '/drivers/:id/status',
  [
    param('id').isUUID().withMessage('معرف السائق غير صحيح'),
    body('status')
      .isIn(['ACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION'])
      .withMessage('الحالة يجب أن تكون ACTIVE أو SUSPENDED أو PENDING_VERIFICATION'),
  ],
  validate,
  updateDriverStatus
);

// GET /api/admin/shipments — كل الشحنات مع فلترة
router.get('/shipments', getAllShipments);

module.exports = router;
