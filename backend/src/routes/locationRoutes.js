// src/routes/locationRoutes.js

const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validateMiddleware');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { updateDriverLocation, getDriverLocation } = require('../controllers/locationController');

// POST /api/location/update — السائق يرسل موقعه
router.post(
  '/update',
  authenticate,
  authorize('DRIVER'),
  [
    body('lat').isFloat({ min: 22, max: 32 }).withMessage('خط العرض غير صحيح لمصر'),
    body('lng').isFloat({ min: 24, max: 37 }).withMessage('خط الطول غير صحيح لمصر'),
    body('shipmentId').optional().isUUID().withMessage('معرف الشحنة غير صحيح'),
    body('speed').optional().isFloat({ min: 0, max: 200 }),
  ],
  validate,
  updateDriverLocation
);

// GET /api/location/shipment/:shipmentId — العميل يجلب موقع السائق
router.get(
  '/shipment/:shipmentId',
  authenticate,
  authorize('CLIENT', 'ADMIN'),
  [param('shipmentId').isUUID().withMessage('معرف الشحنة غير صحيح')],
  validate,
  getDriverLocation
);

module.exports = router;
