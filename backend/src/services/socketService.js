// src/services/socketService.js — تتبع لحظي عبر WebSocket

const { Server } = require('socket.io');
const { verifyAccessToken } = require('../utils/jwt');
const logger = require('../utils/logger');

let io;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // مصادقة WebSocket
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) throw new Error('No token');
      const decoded = verifyAccessToken(token);
      socket.userId = decoded.userId;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.userId} (${socket.userRole})`);

    // انضمام لغرفة الشحنة للتتبع
    socket.on('join_shipment', (shipmentId) => {
      socket.join(`shipment:${shipmentId}`);
      logger.info(`User ${socket.userId} joined shipment room: ${shipmentId}`);
    });

    // مغادرة غرفة الشحنة
    socket.on('leave_shipment', (shipmentId) => {
      socket.leave(`shipment:${shipmentId}`);
    });

    // انضمام لغرفة السائق (للأدمن)
    socket.on('join_driver', (driverId) => {
      if (socket.userRole === 'ADMIN') {
        socket.join(`driver:${driverId}`);
      }
    });

    // السائق يرسل موقعه عبر Socket (للسرعة)
    socket.on('driver_location_update', (data) => {
      const { shipmentId, lat, lng, speed } = data;
      if (shipmentId) {
        io.to(`shipment:${shipmentId}`).emit('driver_location', {
          lat, lng, speed,
          timestamp: new Date().toISOString(),
        });
      }
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.userId}`);
    });
  });

  logger.info('✅ Socket.io initialized');
  return io;
};

const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

module.exports = { initSocket, getIO };
