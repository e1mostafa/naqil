// src/config/database.js

const { PrismaClient } = require('@prisma/client');
const logger = require('../utils/logger');

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development'
    ? ['query', 'info', 'warn', 'error']
    : ['error'],
});

prisma.$on('error', (e) => {
  logger.error('Prisma Error:', e);
});

module.exports = prisma;
