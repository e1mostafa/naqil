// src/routes/shipmentRoutes.js

const express = require('express');
const router = express.Router();
const { body, query, param } = require('express-validator');
const { validate } = require('../middleware/validateMiddleware');
const { authenticate, authorize, requireVerified } = require('../middleware/authMiddleware');
const {
  createShipment,
  getMyShipments,
  getShipmentById,
  cancelShipment,
  getAvailableShipments,
  updateShipmentStatus,
} = require('../controllers/shipmentController');

const VALID_CITIES = [
  'القاهرة', 'الجيزة', 'الإسكندرية', 'أسوان', 'الأقصر', 'سوهاج', 'قنا',
  'أسيوط', 'المنيا', 'بني سويف', 'الفيوم', 'مرسى مطروح', 'الغردقة',
  'شرم الشيخ', 'الإسماعيلية', 'السويس', 'الزقازيق', 'المنصورة', 'طنطا',
  'دمياط', 'بورسعيد', 'الشرقية', 'الدقهلية', 'كفر الشيخ', 'البحيرة',
  'مطروح', 'الوادي الجديد', 'أسيوط', 'أسوان',
];

const VALID_CARGO_TYPES = [
  'BUILDING_MATERIALS', 'AGRICULTURAL', 'FURNITURE',
  'COMMERCIAL_GOODS', 'INDUSTRIAL', 'FOOD', 'OTHER',
];

// POST /api/shipments — إنشاء شحنة (عميل فقط)
router.post(
  '/',
  authenticate,
  requireVerified,
  authorize('CLIENT'),
  [
    body('fromCity').trim().notEmpty().withMessage('مدينة الشحن مطلوبة'),
    body('fromAddress').trim().notEmpty().withMessage('العنوان التفصيلي مطلوب'),
    body('toCity').trim().notEmpty().withMessage('مدينة التسليم مطلوبة'),
    body('toAddress').trim().notEmpty().withMessage('عنوان التسليم مطلوب'),
    body('cargoType').isIn(VALID_CARGO_TYPES).withMessage('نوع البضاعة غير صحيح'),
    body('weightTon')
      .isFloat({ min: 0.1, max: 100 })
      .withMessage('الوزن يجب أن يكون بين 0.1 و 100 طن'),
    body('fromCity').custom((val, { req }) => {
      if (val === req.body.toCity) throw new Error('مدينة الشحن ومدينة التسليم لا يمكن أن تكونا نفس المدينة');
      return true;
    }),
    body('fromLat').optional().isFloat({ min: -90, max: 90 }),
    body('fromLng').optional().isFloat({ min: -180, max: 180 }),
    body('toLat').optional().isFloat({ min: -90, max: 90 }),
    body('toLng').optional().isFloat({ min: -180, max: 180 }),
    body('isFragile').optional().isBoolean(),
    body('requiresCooling').optional().isBoolean(),
  ],
  validate,
  createShipment
);

// GET /api/shipments/my — شحنات العميل
router.get('/my', authenticate, requireVerified, authorize('CLIENT'), getMyShipments);

// GET /api/shipments/available — الطلبات المتاحة للسائق
router.get('/available', authenticate, requireVerified, authorize('DRIVER'), getAvailableShipments);

// GET /api/shipments/:id — تفاصيل شحنة
router.get(
  '/:id',
  authenticate,
  [param('id').isUUID().withMessage('معرف الشحنة غير صحيح')],
  validate,
  getShipmentById
);

// PATCH /api/shipments/:id/cancel — إلغاء شحنة
router.patch(
  '/:id/cancel',
  authenticate,
  authorize('CLIENT'),
  [param('id').isUUID().withMessage('معرف الشحنة غير صحيح')],
  validate,
  cancelShipment
);

// PATCH /api/shipments/:id/status — تحديث حالة الشحنة (سائق)
router.patch(
  '/:id/status',
  authenticate,
  authorize('DRIVER'),
  [
    param('id').isUUID().withMessage('معرف الشحنة غير صحيح'),
    body('status')
      .isIn(['PICKED_UP', 'IN_TRANSIT', 'DELIVERED'])
      .withMessage('الحالة غير صحيحة'),
  ],
  validate,
  updateShipmentStatus
);

module.exports = router;
