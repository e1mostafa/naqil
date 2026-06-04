// src/routes/ratingRoutes.js

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validateMiddleware');
const { authenticate, requireVerified } = require('../middleware/authMiddleware');
const { submitRating } = require('../controllers/ratingController');

// POST /api/ratings — إرسال تقييم
router.post(
  '/',
  authenticate,
  requireVerified,
  [
    body('shipmentId').isUUID().withMessage('معرف الشحنة غير صحيح'),
    body('score')
      .isInt({ min: 1, max: 5 }).withMessage('التقييم يجب أن يكون من 1 إلى 5'),
    body('comment').optional().isLength({ max: 1000 }),
  ],
  validate,
  submitRating
);

module.exports = router;
