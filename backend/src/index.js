// src/index.js — نقطة البداية الرئيسية

require('dotenv').config();
const http = require('http');
const app = require('./app');
const { initSocket } = require('./services/socketService');
const { connectRedis } = require('./config/redis');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// تهيئة Socket.io للتتبع اللحظي
initSocket(server);

async function start() {
  try {
    await connectRedis();
    logger.info('✅ Redis متصل');

    server.listen(PORT, () => {
      logger.info(`🚀 السيرفر يعمل على المنفذ ${PORT}`);
      logger.info(`🌍 البيئة: ${process.env.NODE_ENV}`);
    });
  } catch (error) {
    logger.error('❌ خطأ في بدء السيرفر:', error);
    process.exit(1);
  }
}

start();

// معالجة الأخطاء غير المتوقعة
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});
