// src/routes/paymentRoutes.js

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validateMiddleware');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { initPayment, paymobWebhook, simulateSuccess } = require('../controllers/paymentController');

// POST /api/payments/initiate — بدء الدفع (عميل)
router.post(
  '/initiate',
  authenticate,
  authorize('CLIENT'),
  [
    body('shipmentId').isUUID().withMessage('معرف الشحنة غير صحيح'),
    body('method')
      .isIn(['CASH', 'FAWRY', 'VODAFONE_CASH', 'CREDIT_CARD', 'DEBIT_CARD'])
      .withMessage('طريقة الدفع غير صحيحة'),
  ],
  validate,
  initPayment
);

// POST /api/payments/webhook — Paymob Webhook (لا يحتاج auth)
router.post('/webhook', paymobWebhook);

// POST /api/payments/simulate-success — للتطوير فقط
router.post(
  '/simulate-success',
  authenticate,
  authorize('ADMIN', 'CLIENT'),
  [body('shipmentId').isUUID().withMessage('معرف الشحنة غير صحيح')],
  validate,
  simulateSuccess
);

module.exports = router;
