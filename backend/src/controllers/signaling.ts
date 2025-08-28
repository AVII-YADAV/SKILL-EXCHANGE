import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth';
import { redis } from '../utils/redis';

const joinSessionSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required'),
});

export async function signalingRoutes(fastify: FastifyInstance) {
  // Get session signaling info
  fastify.get('/session/:sessionId', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get signaling information for a session',
      tags: ['Signaling'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['sessionId'],
        properties: {
          sessionId: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            sessionInfo: {
              type: 'object',
              properties: {
                sessionId: { type: 'string' },
                roomId: { type: 'string' },
                participants: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      userId: { type: 'string' },
                      name: { type: 'string' },
                      role: { type: 'string' },
                    },
                  },
                },
                signalingUrl: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { sessionId } = request.params as { sessionId: string };

    // Verify user is part of this session
    const session = await prisma.session.findFirst({
      where: {
        id: sessionId,
        OR: [
          { teacherId: request.user.id },
          { studentId: request.user.id },
        ],
        status: 'IN_PROGRESS',
      },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
          },
        },
        student: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!session) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Session not found or not in progress',
      });
    }

    const participants = [
      {
        userId: session.teacher.id,
        name: session.teacher.name,
        role: 'teacher',
      },
      {
        userId: session.student.id,
        name: session.student.name,
        role: 'student',
      },
    ];

    const sessionInfo = {
      sessionId,
      roomId: sessionId,
      participants,
      signalingUrl: process.env.NEXT_PUBLIC_SIGNALING_URL || 'ws://localhost:8000',
    };

    return reply.send({ sessionInfo });
  });

  // Join session room
  fastify.post('/join', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Join a session room for WebRTC signaling',
      tags: ['Signaling'],
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['sessionId'],
        properties: {
          sessionId: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            roomId: { type: 'string' },
            participants: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  userId: { type: 'string' },
                  name: { type: 'string' },
                  role: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { sessionId } = joinSessionSchema.parse(request.body);

    // Verify user is part of this session
    const session = await prisma.session.findFirst({
      where: {
        id: sessionId,
        OR: [
          { teacherId: request.user.id },
          { studentId: request.user.id },
        ],
        status: 'IN_PROGRESS',
      },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
          },
        },
        student: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!session) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Session not found or not in progress',
      });
    }

    // Store user presence in Redis
    const presenceKey = `session:${sessionId}:presence`;
    await redis.hset(presenceKey, request.user.id, JSON.stringify({
      userId: request.user.id,
      name: request.user.name,
      joinedAt: new Date().toISOString(),
    }));

    // Set expiration for presence data
    await redis.expire(presenceKey, 3600); // 1 hour

    const participants = [
      {
        userId: session.teacher.id,
        name: session.teacher.name,
        role: 'teacher',
      },
      {
        userId: session.student.id,
        name: session.student.name,
        role: 'student',
      },
    ];

    return reply.send({
      message: 'Successfully joined session room',
      roomId: sessionId,
      participants,
    });
  });

  // Leave session room
  fastify.post('/leave', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Leave a session room',
      tags: ['Signaling'],
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['sessionId'],
        properties: {
          sessionId: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { sessionId } = joinSessionSchema.parse(request.body);

    // Remove user presence from Redis
    const presenceKey = `session:${sessionId}:presence`;
    await redis.hdel(presenceKey, request.user.id);

    return reply.send({
      message: 'Successfully left session room',
    });
  });

  // Get session participants
  fastify.get('/session/:sessionId/participants', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get current participants in a session',
      tags: ['Signaling'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['sessionId'],
        properties: {
          sessionId: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            participants: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  userId: { type: 'string' },
                  name: { type: 'string' },
                  joinedAt: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { sessionId } = request.params as { sessionId: string };

    // Verify user is part of this session
    const session = await prisma.session.findFirst({
      where: {
        id: sessionId,
        OR: [
          { teacherId: request.user.id },
          { studentId: request.user.id },
        ],
      },
    });

    if (!session) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Session not found',
      });
    }

    // Get participants from Redis
    const presenceKey = `session:${sessionId}:presence`;
    const presenceData = await redis.hgetall(presenceKey);

    const participants = Object.values(presenceData).map((data: string) => {
      const parsed = JSON.parse(data);
      return {
        userId: parsed.userId,
        name: parsed.name,
        joinedAt: parsed.joinedAt,
      };
    });

    return reply.send({ participants });
  });

  // Get session status
  fastify.get('/session/:sessionId/status', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get session status and connection info',
      tags: ['Signaling'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['sessionId'],
        properties: {
          sessionId: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            sessionId: { type: 'string' },
            status: { type: 'string' },
            startTime: { type: 'string' },
            endTime: { type: 'string' },
            participants: { type: 'number' },
            canJoin: { type: 'boolean' },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { sessionId } = request.params as { sessionId: string };

    // Verify user is part of this session
    const session = await prisma.session.findFirst({
      where: {
        id: sessionId,
        OR: [
          { teacherId: request.user.id },
          { studentId: request.user.id },
        ],
      },
    });

    if (!session) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Session not found',
      });
    }

    // Get participant count from Redis
    const presenceKey = `session:${sessionId}:presence`;
    const participantCount = await redis.hlen(presenceKey);

    const now = new Date();
    const startTime = new Date(session.startTime);
    const endTime = new Date(session.endTime);

    const canJoin = session.status === 'IN_PROGRESS' && 
                   now >= startTime && 
                   now <= endTime;

    return reply.send({
      sessionId,
      status: session.status,
      startTime: session.startTime.toISOString(),
      endTime: session.endTime.toISOString(),
      participants: participantCount,
      canJoin,
    });
  });
}
