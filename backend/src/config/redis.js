// src/config/redis.js

const Redis = require('ioredis');
const logger = require('../utils/logger');

let redis;

const connectRedis = async () => {
  redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    retryStrategy: (times) => Math.min(times * 50, 2000),
    maxRetriesPerRequest: 3,
  });

  redis.on('connect', () => logger.info('Redis connected'));
  redis.on('error', (err) => logger.error('Redis error:', err));

  return redis;
};

const getRedis = () => {
  if (!redis) throw new Error('Redis not initialized');
  return redis;
};

// Cache helpers
const cache = {
  async get(key) {
    const val = await getRedis().get(key);
    return val ? JSON.parse(val) : null;
  },

  async set(key, value, ttlSeconds = 300) {
    await getRedis().setex(key, ttlSeconds, JSON.stringify(value));
  },

  async del(key) {
    await getRedis().del(key);
  },

  async delPattern(pattern) {
    const keys = await getRedis().keys(pattern);
    if (keys.length > 0) await getRedis().del(...keys);
  },
};

module.exports = { connectRedis, getRedis, cache };
