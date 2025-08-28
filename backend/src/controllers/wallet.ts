import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth';

const topupSchema = z.object({
  amount: z.number().min(1, 'Amount must be at least 1'),
  description: z.string().optional(),
});

export async function walletRoutes(fastify: FastifyInstance) {
  // Get wallet balance and transactions
  fastify.get('/', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get current user\'s wallet information',
      tags: ['Wallet'],
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          limit: { type: 'number', default: 20 },
          offset: { type: 'number', default: 0 },
          type: { type: 'string', enum: ['EARNED', 'SPENT', 'REFUNDED', 'TOPUP'] },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            balance: { type: 'number' },
            transactions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  type: { type: 'string' },
                  amount: { type: 'number' },
                  balance: { type: 'number' },
                  description: { type: 'string' },
                  createdAt: { type: 'string' },
                  session: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      skill: {
                        type: 'object',
                        properties: {
                          name: { type: 'string' },
                        },
                      },
                    },
                  },
                },
              },
            },
            total: { type: 'number' },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { limit = 20, offset = 0, type } = request.query as {
      limit?: number;
      offset?: number;
      type?: string;
    };

    // Get user's current balance
    const user = await prisma.user.findUnique({
      where: { id: request.user.id },
      select: { creditBalance: true },
    });

    if (!user) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'User not found',
      });
    }

    // Build where clause for transactions
    const where: any = { userId: request.user.id };
    if (type) {
      where.type = type;
    }

    // Get transactions
    const [transactions, total] = await Promise.all([
      prisma.creditTransaction.findMany({
        where,
        include: {
          session: {
            include: {
              skill: {
                select: { name: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.creditTransaction.count({ where }),
    ]);

    return reply.send({
      balance: user.creditBalance,
      transactions,
      total,
    });
  });

  // Top up credits (development only)
  fastify.post('/topup', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Top up credits (development only)',
      tags: ['Wallet'],
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['amount'],
        properties: {
          amount: { type: 'number', minimum: 1 },
          description: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            newBalance: { type: 'number' },
            transaction: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                type: { type: 'string' },
                amount: { type: 'number' },
                balance: { type: 'number' },
                description: { type: 'string' },
                createdAt: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    // Only allow in development
    if (process.env.NODE_ENV === 'production') {
      return reply.status(403).send({
        error: 'Forbidden',
        message: 'Top up is only available in development',
      });
    }

    const { amount, description } = topupSchema.parse(request.body);

    // Add credits atomically
    const result = await prisma.$transaction(async (tx) => {
      // Update user balance
      const updatedUser = await tx.user.update({
        where: { id: request.user.id },
        data: {
          creditBalance: {
            increment: amount,
          },
        },
      });

      // Create transaction record
      const transaction = await tx.creditTransaction.create({
        data: {
          userId: request.user.id,
          type: 'TOPUP',
          amount,
          balance: updatedUser.creditBalance,
          description: description || 'Credit top up',
        },
      });

      return { updatedUser, transaction };
    });

    return reply.send({
      message: 'Credits added successfully',
      newBalance: result.updatedUser.creditBalance,
      transaction: result.transaction,
    });
  });

  // Get transaction by ID
  fastify.get('/transactions/:id', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get a specific transaction by ID',
      tags: ['Wallet'],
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
            transaction: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                type: { type: 'string' },
                amount: { type: 'number' },
                balance: { type: 'number' },
                description: { type: 'string' },
                createdAt: { type: 'string' },
                session: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    startTime: { type: 'string' },
                    endTime: { type: 'string' },
                    skill: {
                      type: 'object',
                      properties: {
                        name: { type: 'string' },
                      },
                    },
                    teacher: {
                      type: 'object',
                      properties: {
                        name: { type: 'string' },
                      },
                    },
                    student: {
                      type: 'object',
                      properties: {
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
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };

    const transaction = await prisma.creditTransaction.findFirst({
      where: {
        id,
        userId: request.user.id,
      },
      include: {
        session: {
          include: {
            skill: {
              select: { name: true },
            },
            teacher: {
              select: { name: true },
            },
            student: {
              select: { name: true },
            },
          },
        },
      },
    });

    if (!transaction) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Transaction not found',
      });
    }

    return reply.send({ transaction });
  });

  // Get wallet statistics
  fastify.get('/stats', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get wallet statistics',
      tags: ['Wallet'],
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            totalEarned: { type: 'number' },
            totalSpent: { type: 'number' },
            totalTopups: { type: 'number' },
            totalRefunds: { type: 'number' },
            currentBalance: { type: 'number' },
            transactionCount: { type: 'number' },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const [
      totalEarned,
      totalSpent,
      totalTopups,
      totalRefunds,
      transactionCount,
      user,
    ] = await Promise.all([
      prisma.creditTransaction.aggregate({
        where: {
          userId: request.user.id,
          type: 'EARNED',
        },
        _sum: { amount: true },
      }),
      prisma.creditTransaction.aggregate({
        where: {
          userId: request.user.id,
          type: 'SPENT',
        },
        _sum: { amount: true },
      }),
      prisma.creditTransaction.aggregate({
        where: {
          userId: request.user.id,
          type: 'TOPUP',
        },
        _sum: { amount: true },
      }),
      prisma.creditTransaction.aggregate({
        where: {
          userId: request.user.id,
          type: 'REFUNDED',
        },
        _sum: { amount: true },
      }),
      prisma.creditTransaction.count({
        where: { userId: request.user.id },
      }),
      prisma.user.findUnique({
        where: { id: request.user.id },
        select: { creditBalance: true },
      }),
    ]);

    return reply.send({
      totalEarned: totalEarned._sum.amount || 0,
      totalSpent: Math.abs(totalSpent._sum.amount || 0),
      totalTopups: totalTopups._sum.amount || 0,
      totalRefunds: totalRefunds._sum.amount || 0,
      currentBalance: user?.creditBalance || 0,
      transactionCount,
    });
  });

  // Get recent activity
  fastify.get('/activity', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get recent wallet activity',
      tags: ['Wallet'],
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          days: { type: 'number', default: 7 },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            activity: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  date: { type: 'string' },
                  earned: { type: 'number' },
                  spent: { type: 'number' },
                  topups: { type: 'number' },
                  refunds: { type: 'number' },
                },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { days = 7 } = request.query as { days?: number };

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Get transactions grouped by date
    const transactions = await prisma.creditTransaction.findMany({
      where: {
        userId: request.user.id,
        createdAt: {
          gte: startDate,
        },
      },
      select: {
        type: true,
        amount: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    // Group by date
    const activityMap = new Map<string, {
      earned: number;
      spent: number;
      topups: number;
      refunds: number;
    }>();

    transactions.forEach(transaction => {
      const date = transaction.createdAt.toISOString().split('T')[0];
      
      if (!activityMap.has(date)) {
        activityMap.set(date, {
          earned: 0,
          spent: 0,
          topups: 0,
          refunds: 0,
        });
      }

      const activity = activityMap.get(date)!;

      switch (transaction.type) {
        case 'EARNED':
          activity.earned += transaction.amount;
          break;
        case 'SPENT':
          activity.spent += Math.abs(transaction.amount);
          break;
        case 'TOPUP':
          activity.topups += transaction.amount;
          break;
        case 'REFUNDED':
          activity.refunds += transaction.amount;
          break;
      }
    });

    // Convert to array and sort by date
    const activity = Array.from(activityMap.entries())
      .map(([date, data]) => ({
        date,
        ...data,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return reply.send({ activity });
  });
}
