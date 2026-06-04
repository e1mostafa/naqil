// src/services/paymentService.js — Paymob Integration

const prisma = require('../config/database');
const { calculateCommission } = require('./pricingService');
const logger = require('../utils/logger');

const PAYMOB_API_URL = 'https://accept.paymob.com/api';

/**
 * الخطوة 1: الحصول على Authentication Token من Paymob
 */
const getPaymobAuthToken = async () => {
  const response = await fetch(`${PAYMOB_API_URL}/auth/tokens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: process.env.PAYMOB_API_KEY }),
  });

  const data = await response.json();
  if (!data.token) throw new Error('Paymob auth failed');
  return data.token;
};

/**
 * الخطوة 2: إنشاء طلب دفع
 */
const createPaymobOrder = async (authToken, amountEgp, shipmentId) => {
  const amountCents = Math.round(amountEgp * 100);

  const response = await fetch(`${PAYMOB_API_URL}/ecommerce/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      auth_token: authToken,
      delivery_needed: false,
      amount_cents: amountCents,
      currency: 'EGP',
      merchant_order_id: shipmentId,
      items: [{
        name: `شحنة #${shipmentId.slice(0, 8)}`,
        amount_cents: amountCents,
        description: 'خدمة نقل بضائع - ناقل',
        quantity: 1,
      }],
    }),
  });

  const data = await response.json();
  return data.id;
};

/**
 * الخطوة 3: إنشاء Payment Key
 */
const createPaymentKey = async (authToken, paymobOrderId, amountEgp, client, integrationId) => {
  const response = await fetch(`${PAYMOB_API_URL}/acceptance/payment_keys`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_token: authToken,
      amount_cents: Math.round(amountEgp * 100),
      expiration: 3600,
      order_id: paymobOrderId,
      billing_data: {
        first_name: client.name.split(' ')[0] || 'عميل',
        last_name: client.name.split(' ')[1] || 'ناقل',
        phone_number: client.phone,
        email: client.email || 'client@naqil.eg',
        apartment: 'NA',
        floor: 'NA',
        street: 'NA',
        building: 'NA',
        city: 'Cairo',
        country: 'EG',
        postal_code: 'NA',
        state: 'Cairo',
      },
      currency: 'EGP',
      integration_id: integrationId,
    }),
  });

  const data = await response.json();
  return data.token;
};

/**
 * بدء عملية الدفع الإلكتروني
 */
const initiatePayment = async (shipmentId, method, userId) => {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
    include: { client: { include: { user: true } } },
  });

  if (!shipment) throw new Error('الشحنة غير موجودة');
  if (!shipment.finalPrice) throw new Error('لم يتم تحديد السعر النهائي');

  const amount = shipment.finalPrice;
  const { commissionEgp, driverEarning } = calculateCommission(amount);

  // في وضع التطوير: محاكاة الدفع
  if (process.env.NODE_ENV === 'development') {
    const payment = await prisma.payment.upsert({
      where: { shipmentId },
      create: {
        shipmentId,
        amountEgp: amount,
        commissionEgp,
        driverEarning,
        method,
        status: 'PENDING',
        transactionRef: `DEV-${Date.now()}`,
      },
      update: { method, status: 'PENDING' },
    });

    return {
      paymentId: payment.id,
      iframeUrl: null,
      isDev: true,
      message: 'وضع التطوير — استخدم /api/payments/simulate-success',
    };
  }

  // Paymob integration
  const integrationIds = {
    CREDIT_CARD: process.env.PAYMOB_INTEGRATION_ID_CARD,
    DEBIT_CARD: process.env.PAYMOB_INTEGRATION_ID_CARD,
    FAWRY: process.env.PAYMOB_INTEGRATION_ID_FAWRY,
    VODAFONE_CASH: process.env.PAYMOB_INTEGRATION_ID_VODAFONE,
  };

  const integrationId = integrationIds[method];
  if (!integrationId) throw new Error('طريقة دفع غير مدعومة');

  const authToken = await getPaymobAuthToken();
  const paymobOrderId = await createPaymobOrder(authToken, amount, shipmentId);
  const paymentKey = await createPaymentKey(authToken, paymobOrderId, amount, shipment.client, integrationId);

  await prisma.payment.upsert({
    where: { shipmentId },
    create: {
      shipmentId,
      amountEgp: amount,
      commissionEgp,
      driverEarning,
      method,
      status: 'PENDING',
      paymobOrderId: String(paymobOrderId),
    },
    update: {
      method,
      status: 'PENDING',
      paymobOrderId: String(paymobOrderId),
    },
  });

  return {
    paymentKey,
    iframeUrl: `https://accept.paymob.com/api/acceptance/iframes/${process.env.PAYMOB_IFRAME_ID}?payment_token=${paymentKey}`,
  };
};

/**
 * معالجة Webhook من Paymob
 */
const handlePaymobWebhook = async (data) => {
  const crypto = require('crypto');
  const { obj } = data;

  // التحقق من HMAC
  const hmacString = [
    obj.amount_cents, obj.created_at, obj.currency, obj.error_occured,
    obj.has_parent_transaction, obj.id, obj.integration_id, obj.is_3d_secure,
    obj.is_auth, obj.is_capture, obj.is_refunded, obj.is_standalone_payment,
    obj.is_voided, obj.order?.id, obj.owner, obj.pending, obj.source_data?.pan,
    obj.source_data?.sub_type, obj.source_data?.type, obj.success,
  ].join('');

  const computedHmac = crypto
    .createHmac('sha512', process.env.PAYMOB_HMAC_SECRET)
    .update(hmacString)
    .digest('hex');

  if (computedHmac !== data.hmac) {
    throw new Error('Invalid HMAC signature');
  }

  if (obj.success) {
    await prisma.payment.updateMany({
      where: { paymobOrderId: String(obj.order.id) },
      data: {
        status: 'PAID',
        transactionRef: String(obj.id),
        paidAt: new Date(),
      },
    });
    logger.info(`Payment successful for order: ${obj.order.id}`);
  }
};

module.exports = { initiatePayment, handlePaymobWebhook };
