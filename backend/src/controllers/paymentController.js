// src/controllers/paymentController.js

const prisma = require('../config/database');
const { initiatePayment, handlePaymobWebhook } = require('../services/paymentService');
const { sendSuccess, sendError } = require('../utils/response');
const logger = require('../utils/logger');

// بدء الدفع
const initPayment = async (req, res) => {
  try {
    const { shipmentId, method } = req.body;
    const validMethods = ['CASH', 'FAWRY', 'VODAFONE_CASH', 'CREDIT_CARD', 'DEBIT_CARD'];

    if (!validMethods.includes(method)) {
      return sendError(res, 'طريقة دفع غير صحيحة', 400);
    }

    const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId } });
    if (!shipment) return sendError(res, 'الشحنة غير موجودة', 404);
    if (shipment.clientId !== req.user.id) return sendError(res, 'ليس لديك صلاحية', 403);

    // الدفع كاش: تسجيل مباشر
    if (method === 'CASH') {
      const { calculateCommission } = require('../services/pricingService');
      const { commissionEgp, driverEarning } = calculateCommission(shipment.finalPrice);

      const payment = await prisma.payment.upsert({
        where: { shipmentId },
        create: {
          shipmentId,
          amountEgp: shipment.finalPrice,
          commissionEgp,
          driverEarning,
          method: 'CASH',
          status: 'PENDING',
        },
        update: { method: 'CASH', status: 'PENDING' },
      });

      return sendSuccess(res, { payment, method: 'CASH' }, 'تم تسجيل الدفع كاش — ادفع للسائق عند الاستلام');
    }

    const result = await initiatePayment(shipmentId, method, req.user.id);
    sendSuccess(res, result, 'تم إنشاء طلب الدفع');
  } catch (error) {
    logger.error('Init payment error:', error);
    res.status(500).json({ success: false, message: error.message || 'خطأ في الدفع' });
  }
};

// Paymob Webhook
const paymobWebhook = async (req, res) => {
  try {
    await handlePaymobWebhook(req.body);
    res.json({ success: true });
  } catch (error) {
    logger.error('Paymob webhook error:', error);
    res.status(400).json({ success: false });
  }
};

// محاكاة نجاح الدفع (للتطوير فقط)
const simulateSuccess = async (req, res) => {
  if (process.env.NODE_ENV !== 'development') {
    return sendError(res, 'غير متاح في الإنتاج', 403);
  }

  const { shipmentId } = req.body;

  await prisma.payment.updateMany({
    where: { shipmentId },
    data: { status: 'PAID', paidAt: new Date() },
  });

  sendSuccess(res, null, '[DEV] تم محاكاة نجاح الدفع');
};

module.exports = { initPayment, paymobWebhook, simulateSuccess };
