import{ Redis }from 'ioredis';

export const redisClient = new Redis(process.env.REDIS_URL || `redis://${process.env.REDIS_HOST}:${process.env.REDIS_PORT}`);

redisClient.on('error', (err) => console.error('Redis Client Error', err.message));
redisClient.on('connect', () => console.log('Redis connected'));