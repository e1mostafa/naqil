// src/routes/driverRoutes.js

const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validateMiddleware');
const { authenticate, authorize, requireVerified } = require('../middleware/authMiddleware');
const {
  upsertDriverProfile,
  getMyDriverProfile,
  updateDriverStatus,
  getDriverShipments,
} = require('../controllers/driverController');

const VALID_VEHICLE_TYPES = ['PICKUP', 'SMALL_TRUCK', 'MEDIUM_TRUCK', 'LARGE_TRUCK', 'REFRIGERATED'];

// POST /api/drivers/profile — إنشاء/تحديث ملف السائق
router.post(
  '/profile',
  authenticate,
  requireVerified,
  authorize('DRIVER'),
  [
    body('licenseNumber')
      .trim()
      .notEmpty().withMessage('رقم الرخصة مطلوب')
      .isLength({ min: 5, max: 30 }),
    body('nationalId')
      .trim()
      .notEmpty().withMessage('الرقم القومي مطلوب')
      .isLength({ min: 14, max: 14 }).withMessage('الرقم القومي 14 خانة'),
    body('vehicleType')
      .isIn(VALID_VEHICLE_TYPES).withMessage('نوع العربية غير صحيح'),
    body('vehiclePlate')
      .trim()
      .notEmpty().withMessage('رقم اللوحة مطلوب')
      .isLength({ min: 3, max: 20 }),
    body('vehicleCapacityTon')
      .optional()
      .isFloat({ min: 0.1, max: 100 }).withMessage('الطاقة الاستيعابية غير صحيحة'),
    body('vehicleYear')
      .optional()
      .isInt({ min: 1990, max: new Date().getFullYear() }).withMessage('سنة الصنع غير صحيحة'),
  ],
  validate,
  upsertDriverProfile
);

// GET /api/drivers/profile — ملف السائق الخاص
router.get('/profile', authenticate, authorize('DRIVER'), getMyDriverProfile);

// PATCH /api/drivers/status — تحديث حالة السائق
router.patch(
  '/status',
  authenticate,
  authorize('DRIVER'),
  [
    body('status')
      .isIn(['ACTIVE', 'OFFLINE']).withMessage('الحالة يجب أن تكون ACTIVE أو OFFLINE'),
  ],
  validate,
  updateDriverStatus
);

// GET /api/drivers/shipments — شحنات السائق
router.get('/shipments', authenticate, authorize('DRIVER'), getDriverShipments);

module.exports = router;
