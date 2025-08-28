import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { Server } from 'socket.io';
import { createServer } from 'http';

import { authRoutes } from './controllers/auth';
import { userRoutes } from './controllers/user';
import { skillRoutes } from './controllers/skill';
import { sessionRoutes } from './controllers/session';
import { walletRoutes } from './controllers/wallet';
import { aiCoachRoutes } from './controllers/ai-coach';
import { matchingRoutes } from './controllers/matching';
import { signalingRoutes } from './controllers/signaling';

import { errorHandler } from './middleware/error-handler';
import { authMiddleware } from './middleware/auth';
import { validateEnv } from './utils/env';
import { logger } from './utils/logger';
import { redis } from './utils/redis';
import { prisma } from './utils/prisma';

// Validate environment variables
validateEnv();

const fastify = Fastify({
  logger: logger,
  trustProxy: true,
});

// Create HTTP server for Socket.IO
const server = createServer(fastify.server);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

// Register plugins
await fastify.register(cors, {
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
});

await fastify.register(helmet, {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
});

await fastify.register(rateLimit, {
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  timeWindow: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
});

// Swagger documentation
await fastify.register(swagger, {
  swagger: {
    info: {
      title: 'SkillXchange API',
      description: 'API documentation for SkillXchange platform',
      version: '1.0.0',
    },
    host: 'localhost:8000',
    schemes: ['http'],
    consumes: ['application/json'],
    produces: ['application/json'],
    securityDefinitions: {
      bearerAuth: {
        type: 'apiKey',
        name: 'Authorization',
        in: 'header',
        description: 'JWT token',
      },
    },
  },
});

await fastify.register(swaggerUi, {
  routePrefix: '/docs',
  uiConfig: {
    docExpansion: 'list',
    deepLinking: false,
  },
});

// Register middleware
fastify.setErrorHandler(errorHandler);

// Register routes
fastify.register(authRoutes, { prefix: '/api/auth' });
fastify.register(userRoutes, { prefix: '/api/users' });
fastify.register(skillRoutes, { prefix: '/api/skills' });
fastify.register(sessionRoutes, { prefix: '/api/sessions' });
fastify.register(walletRoutes, { prefix: '/api/wallet' });
fastify.register(aiCoachRoutes, { prefix: '/api/ai' });
fastify.register(matchingRoutes, { prefix: '/api/matches' });
fastify.register(signalingRoutes, { prefix: '/api/signaling' });

// Health check endpoint
fastify.get('/health', async (request, reply) => {
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`;
    
    // Check Redis connection
    await redis.ping();
    
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'connected',
        redis: 'connected',
      },
    };
  } catch (error) {
    fastify.log.error('Health check failed:', error);
    reply.status(503);
    return {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
});

// Socket.IO connection handling
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication token required'));
    }

    const decoded = await authMiddleware.verifyToken(token);
    socket.data.userId = decoded.userId;
    next();
  } catch (error) {
    next(new Error('Invalid authentication token'));
  }
});

io.on('connection', (socket) => {
  logger.info(`User ${socket.data.userId} connected to signaling server`);

  // Join user's personal room
  socket.join(`user:${socket.data.userId}`);

  // Handle session join
  socket.on('join-session', (sessionId: string) => {
    socket.join(`session:${sessionId}`);
    logger.info(`User ${socket.data.userId} joined session ${sessionId}`);
  });

  // Handle WebRTC signaling
  socket.on('offer', (data) => {
    socket.to(`session:${data.sessionId}`).emit('offer', {
      ...data,
      from: socket.data.userId,
    });
  });

  socket.on('answer', (data) => {
    socket.to(`session:${data.sessionId}`).emit('answer', {
      ...data,
      from: socket.data.userId,
    });
  });

  socket.on('ice-candidate', (data) => {
    socket.to(`session:${data.sessionId}`).emit('ice-candidate', {
      ...data,
      from: socket.data.userId,
    });
  });

  socket.on('disconnect', () => {
    logger.info(`User ${socket.data.userId} disconnected from signaling server`);
  });
});

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  
  // Close Fastify
  await fastify.close();
  
  // Close Socket.IO
  io.close();
  
  // Close Redis connection
  await redis.quit();
  
  // Close Prisma connection
  await prisma.$disconnect();
  
  logger.info('Graceful shutdown completed');
  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server
const start = async () => {
  try {
    const port = parseInt(process.env.PORT || '8000');
    const host = process.env.NODE_ENV === 'production' ? '0.0.0.0' : 'localhost';
    
    await fastify.ready();
    
    server.listen(port, host, () => {
      logger.info(`🚀 Server running on http://${host}:${port}`);
      logger.info(`📚 API Documentation available at http://${host}:${port}/docs`);
      logger.info(`🔌 WebRTC Signaling server running on ws://${host}:${port}`);
    });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
