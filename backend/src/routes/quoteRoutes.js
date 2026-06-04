// src/routes/quoteRoutes.js

const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const { validate } = require('../middleware/validateMiddleware');
const { authenticate, authorize, requireVerified } = require('../middleware/authMiddleware');
const { submitQuote, acceptQuote } = require('../controllers/quoteController');

// POST /api/quotes — إرسال عرض سعر (سائق)
router.post(
  '/',
  authenticate,
  requireVerified,
  authorize('DRIVER'),
  [
    body('shipmentId').isUUID().withMessage('معرف الشحنة غير صحيح'),
    body('amountEgp')
      .isFloat({ min: 100 }).withMessage('السعر يجب أن يكون 100 جنيه على الأقل')
      .isFloat({ max: 500000 }).withMessage('السعر مرتفع جدًا'),
    body('notes').optional().isLength({ max: 500 }),
  ],
  validate,
  submitQuote
);

// POST /api/quotes/:id/accept — قبول عرض سعر (عميل)
router.post(
  '/:id/accept',
  authenticate,
  requireVerified,
  authorize('CLIENT'),
  [param('id').isUUID().withMessage('معرف العرض غير صحيح')],
  validate,
  acceptQuote
);

module.exports = router;
