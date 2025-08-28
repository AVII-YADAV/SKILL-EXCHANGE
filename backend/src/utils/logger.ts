import pino from 'pino';

const logLevel = process.env.LOG_LEVEL || 'info';

// Only use pino-pretty in development
const transport = process.env.NODE_ENV === 'development' ? {
  target: 'pino-pretty',
  options: {
    colorize: true,
    translateTime: 'SYS:standard',
    ignore: 'pid,hostname',
  },
} : undefined;

export const logger = pino({
  level: logLevel,
  transport,
  base: {
    env: process.env.NODE_ENV,
  },
});
