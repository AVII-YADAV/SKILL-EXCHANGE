import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth';
import { redis } from '../utils/redis';

const scheduleSessionSchema = z.object({
  teacherId: z.string().min(1, 'Teacher ID is required'),
  skillId: z.string().min(1, 'Skill ID is required'),
  startTime: z.string().datetime('Invalid start time'),
  endTime: z.string().datetime('Invalid end time'),
  notes: z.string().optional(),
});

const rateSessionSchema = z.object({
  rating: z.number().min(1).max(5),
  comment: z.string().optional(),
});

export async function sessionRoutes(fastify: FastifyInstance) {
  // Get user's sessions
  fastify.get('/', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get current user\'s sessions',
      tags: ['Sessions'],
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] },
          role: { type: 'string', enum: ['teacher', 'student'] },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            sessions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  startTime: { type: 'string' },
                  endTime: { type: 'string' },
                  status: { type: 'string' },
                  credits: { type: 'number' },
                  notes: { type: 'string' },
                  teacher: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      avatar: { type: 'string' },
                    },
                  },
                  student: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      avatar: { type: 'string' },
                    },
                  },
                  skill: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { status, role } = request.query as {
      status?: string;
      role?: string;
    };

    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (role === 'teacher') {
      where.teacherId = request.user.id;
    } else if (role === 'student') {
      where.studentId = request.user.id;
    } else {
      where.OR = [
        { teacherId: request.user.id },
        { studentId: request.user.id },
      ];
    }

    const sessions = await prisma.session.findMany({
      where,
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
        student: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
        skill: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { startTime: 'desc' },
    });

    return reply.send({ sessions });
  });

  // Get session by ID
  fastify.get('/:id', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get a specific session by ID',
      tags: ['Sessions'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            session: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                startTime: { type: 'string' },
                endTime: { type: 'string' },
                status: { type: 'string' },
                credits: { type: 'number' },
                notes: { type: 'string' },
                meetingUrl: { type: 'string' },
                teacher: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    name: { type: 'string' },
                    avatar: { type: 'string' },
                  },
                },
                student: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    name: { type: 'string' },
                    avatar: { type: 'string' },
                  },
                },
                skill: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    name: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };

    const session = await prisma.session.findFirst({
      where: {
        id,
        OR: [
          { teacherId: request.user.id },
          { studentId: request.user.id },
        ],
      },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
        student: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
        skill: {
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
        message: 'Session not found',
      });
    }

    return reply.send({ session });
  });

  // Schedule a session
  fastify.post('/', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Schedule a new session',
      tags: ['Sessions'],
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['teacherId', 'skillId', 'startTime', 'endTime'],
        properties: {
          teacherId: { type: 'string' },
          skillId: { type: 'string' },
          startTime: { type: 'string', format: 'date-time' },
          endTime: { type: 'string', format: 'date-time' },
          notes: { type: 'string' },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            session: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                startTime: { type: 'string' },
                endTime: { type: 'string' },
                status: { type: 'string' },
                credits: { type: 'number' },
                notes: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { teacherId, skillId, startTime, endTime, notes } = scheduleSessionSchema.parse(request.body);

    // Validate that user is not scheduling with themselves
    if (teacherId === request.user.id) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Cannot schedule a session with yourself',
      });
    }

    // Check if teacher exists and has the skill
    const teachingSkill = await prisma.teachingSkill.findUnique({
      where: {
        userId_skillId: {
          userId: teacherId,
          skillId,
        },
      },
      include: {
        skill: true,
      },
    });

    if (!teachingSkill) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Teacher does not offer this skill',
      });
    }

    // Check if student has enough credits
    const student = await prisma.user.findUnique({
      where: { id: request.user.id },
      select: { creditBalance: true },
    });

    if (!student) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Student not found',
      });
    }

    const sessionDuration = new Date(endTime).getTime() - new Date(startTime).getTime();
    const hours = sessionDuration / (1000 * 60 * 60);
    const requiredCredits = Math.ceil(hours * teachingSkill.hourlyRate);

    if (student.creditBalance < requiredCredits) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Insufficient credits',
      });
    }

    // Create session and deduct credits atomically
    const result = await prisma.$transaction(async (tx) => {
      // Deduct credits from student
      const updatedStudent = await tx.user.update({
        where: { id: request.user.id },
        data: {
          creditBalance: {
            decrement: requiredCredits,
          },
        },
      });

      // Create credit transaction
      await tx.creditTransaction.create({
        data: {
          userId: request.user.id,
          type: 'SPENT',
          amount: -requiredCredits,
          balance: updatedStudent.creditBalance,
          description: `Session booking with ${teacherId}`,
        },
      });

      // Create session
      const session = await tx.session.create({
        data: {
          teacherId,
          studentId: request.user.id,
          skillId,
          startTime: new Date(startTime),
          endTime: new Date(endTime),
          credits: requiredCredits,
          notes,
        },
      });

      return session;
    });

    return reply.status(201).send({ session: result });
  });

  // Start a session
  fastify.post('/:id/start', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Start a session and get WebRTC signaling info',
      tags: ['Sessions'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            session: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                status: { type: 'string' },
                meetingUrl: { type: 'string' },
              },
            },
            signalingInfo: {
              type: 'object',
              properties: {
                roomId: { type: 'string' },
                token: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };

    const session = await prisma.session.findFirst({
      where: {
        id,
        OR: [
          { teacherId: request.user.id },
          { studentId: request.user.id },
        ],
        status: 'SCHEDULED',
      },
    });

    if (!session) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Session not found or not ready to start',
      });
    }

    // Check if it's time to start the session
    const now = new Date();
    const startTime = new Date(session.startTime);
    const timeDiff = startTime.getTime() - now.getTime();

    if (timeDiff > 5 * 60 * 1000) { // 5 minutes before start time
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Session cannot be started yet',
      });
    }

    // Update session status
    const updatedSession = await prisma.session.update({
      where: { id },
      data: {
        status: 'IN_PROGRESS',
        meetingUrl: `https://skillxchange.com/session/${id}`,
      },
    });

    // Generate signaling token
    const signalingToken = await authMiddleware.verifyToken(request.headers.authorization!.substring(7));

    // Store session info in Redis for signaling
    await redis.setex(`session:${id}:info`, 3600, JSON.stringify({
      teacherId: session.teacherId,
      studentId: session.studentId,
      roomId: id,
    }));

    return reply.send({
      session: {
        id: updatedSession.id,
        status: updatedSession.status,
        meetingUrl: updatedSession.meetingUrl,
      },
      signalingInfo: {
        roomId: id,
        token: signalingToken,
      },
    });
  });

  // Complete a session
  fastify.post('/:id/complete', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Complete a session and transfer credits',
      tags: ['Sessions'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            session: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                status: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };

    const session = await prisma.session.findFirst({
      where: {
        id,
        OR: [
          { teacherId: request.user.id },
          { studentId: request.user.id },
        ],
        status: 'IN_PROGRESS',
      },
    });

    if (!session) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Session not found or not in progress',
      });
    }

    // Transfer credits atomically
    await prisma.$transaction(async (tx) => {
      // Add credits to teacher
      const updatedTeacher = await tx.user.update({
        where: { id: session.teacherId },
        data: {
          creditBalance: {
            increment: session.credits,
          },
        },
      });

      // Create credit transaction for teacher
      await tx.creditTransaction.create({
        data: {
          userId: session.teacherId,
          type: 'EARNED',
          amount: session.credits,
          balance: updatedTeacher.creditBalance,
          sessionId: session.id,
          description: `Session completion with ${session.studentId}`,
        },
      });

      // Update session status
      await tx.session.update({
        where: { id },
        data: { status: 'COMPLETED' },
      });
    });

    return reply.send({
      message: 'Session completed successfully',
      session: {
        id: session.id,
        status: 'COMPLETED',
      },
    });
  });

  // Rate a session
  fastify.post('/:id/rate', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Rate a completed session',
      tags: ['Sessions'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string' },
        },
      },
      body: {
        type: 'object',
        required: ['rating'],
        properties: {
          rating: { type: 'number', minimum: 1, maximum: 5 },
          comment: { type: 'string' },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            rating: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                rating: { type: 'number' },
                comment: { type: 'string' },
                createdAt: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const { rating, comment } = rateSessionSchema.parse(request.body);

    const session = await prisma.session.findFirst({
      where: {
        id,
        OR: [
          { teacherId: request.user.id },
          { studentId: request.user.id },
        ],
        status: 'COMPLETED',
      },
    });

    if (!session) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Session not found or not completed',
      });
    }

    // Determine who is being rated
    const toUserId = request.user.id === session.teacherId ? session.studentId : session.teacherId;

    // Check if user already rated this session
    const existingRating = await prisma.rating.findUnique({
      where: {
        sessionId_fromUserId: {
          sessionId: id,
          fromUserId: request.user.id,
        },
      },
    });

    if (existingRating) {
      return reply.status(409).send({
        error: 'Conflict',
        message: 'You have already rated this session',
      });
    }

    const newRating = await prisma.rating.create({
      data: {
        sessionId: id,
        fromUserId: request.user.id,
        toUserId,
        rating,
        comment,
      },
    });

    return reply.status(201).send({ rating: newRating });
  });

  // Cancel a session
  fastify.post('/:id/cancel', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Cancel a scheduled session',
      tags: ['Sessions'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            session: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                status: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };

    const session = await prisma.session.findFirst({
      where: {
        id,
        OR: [
          { teacherId: request.user.id },
          { studentId: request.user.id },
        ],
        status: 'SCHEDULED',
      },
    });

    if (!session) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Session not found or cannot be cancelled',
      });
    }

    // Refund credits to student if cancelled by student
    if (request.user.id === session.studentId) {
      await prisma.$transaction(async (tx) => {
        // Refund credits to student
        const updatedStudent = await tx.user.update({
          where: { id: session.studentId },
          data: {
            creditBalance: {
              increment: session.credits,
            },
          },
        });

        // Create credit transaction
        await tx.creditTransaction.create({
          data: {
            userId: session.studentId,
            type: 'REFUNDED',
            amount: session.credits,
            balance: updatedStudent.creditBalance,
            sessionId: session.id,
            description: 'Session cancellation refund',
          },
        });

        // Update session status
        await tx.session.update({
          where: { id },
          data: { status: 'CANCELLED' },
        });
      });
    } else {
      // Teacher cancellation - just update status
      await prisma.session.update({
        where: { id },
        data: { status: 'CANCELLED' },
      });
    }

    return reply.send({
      message: 'Session cancelled successfully',
      session: {
        id: session.id,
        status: 'CANCELLED',
      },
    });
  });
}
