// src/services/notificationService.js — إشعارات Push عبر Firebase FCM

const prisma = require('../config/database');
const logger = require('../utils/logger');

// تهيئة Firebase Admin (اختياري في التطوير)
let firebaseApp = null;
let messaging = null;

const initFirebase = () => {
  try {
    if (!process.env.FIREBASE_PROJECT_ID) {
      logger.warn('Firebase not configured — push notifications disabled');
      return;
    }

    const admin = require('firebase-admin');
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      }),
    });
    messaging = admin.messaging();
    logger.info('✅ Firebase initialized');
  } catch (error) {
    logger.error('Firebase init error:', error.message);
  }
};

/**
 * إشعار مستخدم بعينه
 */
const notifyUser = async (userId, title, shipmentId = null, body = '') => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { fcmToken: true, name: true },
    });

    if (!user?.fcmToken) return;

    const message = {
      token: user.fcmToken,
      notification: { title, body },
      data: {
        type: 'shipment_update',
        shipmentId: shipmentId || '',
        timestamp: new Date().toISOString(),
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'shipment_updates',
          sound: 'default',
        },
      },
      apns: {
        payload: {
          aps: {
            sound: 'default',
            badge: 1,
          },
        },
      },
    };

    if (messaging) {
      await messaging.send(message);
    } else {
      logger.info(`[FCM Mock] إلى ${user.name}: ${title}`);
    }
  } catch (error) {
    logger.error('Send notification error:', error.message);
  }
};

/**
 * إشعار السائقين المتاحين على مسار معين
 */
const notifyDriversNearRoute = async (shipment) => {
  try {
    const activeDrivers = await prisma.driver.findMany({
      where: { status: 'ACTIVE' },
      include: { user: { select: { id: true, fcmToken: true } } },
      take: 50,
    });

    const notifications = activeDrivers
      .filter(d => d.user.fcmToken)
      .map(d => notifyUser(
        d.user.id,
        `📦 طلب شحنة جديد: ${shipment.fromCity} ← ${shipment.toCity}`,
        shipment.id,
        `الوزن: ${shipment.weightTon} طن | السعر التقديري: ${shipment.estimatedPrice} جنيه`
      ));

    await Promise.allSettled(notifications);
    logger.info(`Notified ${notifications.length} drivers about shipment ${shipment.id}`);
  } catch (error) {
    logger.error('Notify drivers error:', error.message);
  }
};

initFirebase();

module.exports = { notifyUser, notifyDriversNearRoute };
