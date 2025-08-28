import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth';

const updateProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
  bio: z.string().optional(),
  avatar: z.string().url('Invalid avatar URL').optional(),
});

const addTeachingSkillSchema = z.object({
  skillId: z.string().min(1, 'Skill ID is required'),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']),
  hourlyRate: z.number().min(1, 'Hourly rate must be at least 1'),
});

const addLearningSkillSchema = z.object({
  skillId: z.string().min(1, 'Skill ID is required'),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']),
});

const availabilitySlotSchema = z.object({
  dayOfWeek: z.number().min(0).max(6),
  startTime: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)'),
  endTime: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)'),
  timezone: z.string().default('UTC'),
});

export async function userRoutes(fastify: FastifyInstance) {
  // Get user profile
  fastify.get('/profile', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get current user profile',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            user: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                email: { type: 'string' },
                name: { type: 'string' },
                bio: { type: 'string' },
                avatar: { type: 'string' },
                creditBalance: { type: 'number' },
                createdAt: { type: 'string' },
                updatedAt: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const user = await prisma.user.findUnique({
      where: { id: request.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        bio: true,
        avatar: true,
        creditBalance: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'User not found',
      });
    }

    return reply.send({ user });
  });

  // Update user profile
  fastify.put('/profile', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Update current user profile',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        properties: {
          name: { type: 'string', minLength: 2 },
          bio: { type: 'string' },
          avatar: { type: 'string', format: 'uri' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            user: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                email: { type: 'string' },
                name: { type: 'string' },
                bio: { type: 'string' },
                avatar: { type: 'string' },
                creditBalance: { type: 'number' },
                updatedAt: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const updateData = updateProfileSchema.parse(request.body);

    const user = await prisma.user.update({
      where: { id: request.user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        bio: true,
        avatar: true,
        creditBalance: true,
        updatedAt: true,
      },
    });

    return reply.send({ user });
  });

  // Get user's teaching skills
  fastify.get('/teaching-skills', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get current user\'s teaching skills',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            teachingSkills: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  level: { type: 'string' },
                  hourlyRate: { type: 'number' },
                  skill: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      description: { type: 'string' },
                      category: { type: 'string' },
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
    const teachingSkills = await prisma.teachingSkill.findMany({
      where: { userId: request.user.id },
      include: {
        skill: true,
      },
    });

    return reply.send({ teachingSkills });
  });

  // Add teaching skill
  fastify.post('/teaching-skills', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Add a teaching skill to current user',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['skillId', 'level', 'hourlyRate'],
        properties: {
          skillId: { type: 'string' },
          level: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'] },
          hourlyRate: { type: 'number', minimum: 1 },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            teachingSkill: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                level: { type: 'string' },
                hourlyRate: { type: 'number' },
                skill: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    name: { type: 'string' },
                    description: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { skillId, level, hourlyRate } = addTeachingSkillSchema.parse(request.body);

    // Check if skill exists
    const skill = await prisma.skill.findUnique({
      where: { id: skillId },
    });

    if (!skill) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Skill not found',
      });
    }

    // Check if user already has this teaching skill
    const existingSkill = await prisma.teachingSkill.findUnique({
      where: {
        userId_skillId: {
          userId: request.user.id,
          skillId,
        },
      },
    });

    if (existingSkill) {
      return reply.status(409).send({
        error: 'Conflict',
        message: 'You already have this teaching skill',
      });
    }

    const teachingSkill = await prisma.teachingSkill.create({
      data: {
        userId: request.user.id,
        skillId,
        level,
        hourlyRate,
      },
      include: {
        skill: true,
      },
    });

    return reply.status(201).send({ teachingSkill });
  });

  // Remove teaching skill
  fastify.delete('/teaching-skills/:skillId', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Remove a teaching skill from current user',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['skillId'],
        properties: {
          skillId: { type: 'string' },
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
    const { skillId } = request.params as { skillId: string };

    const teachingSkill = await prisma.teachingSkill.findUnique({
      where: {
        userId_skillId: {
          userId: request.user.id,
          skillId,
        },
      },
    });

    if (!teachingSkill) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Teaching skill not found',
      });
    }

    await prisma.teachingSkill.delete({
      where: { id: teachingSkill.id },
    });

    return reply.send({
      message: 'Teaching skill removed successfully',
    });
  });

  // Get user's learning skills
  fastify.get('/learning-skills', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get current user\'s learning skills',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            learningSkills: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  level: { type: 'string' },
                  skill: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      name: { type: 'string' },
                      description: { type: 'string' },
                      category: { type: 'string' },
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
    const learningSkills = await prisma.learningSkill.findMany({
      where: { userId: request.user.id },
      include: {
        skill: true,
      },
    });

    return reply.send({ learningSkills });
  });

  // Add learning skill
  fastify.post('/learning-skills', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Add a learning skill to current user',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['skillId', 'level'],
        properties: {
          skillId: { type: 'string' },
          level: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'] },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            learningSkill: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                level: { type: 'string' },
                skill: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    name: { type: 'string' },
                    description: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { skillId, level } = addLearningSkillSchema.parse(request.body);

    // Check if skill exists
    const skill = await prisma.skill.findUnique({
      where: { id: skillId },
    });

    if (!skill) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Skill not found',
      });
    }

    // Check if user already has this learning skill
    const existingSkill = await prisma.learningSkill.findUnique({
      where: {
        userId_skillId: {
          userId: request.user.id,
          skillId,
        },
      },
    });

    if (existingSkill) {
      return reply.status(409).send({
        error: 'Conflict',
        message: 'You already have this learning skill',
      });
    }

    const learningSkill = await prisma.learningSkill.create({
      data: {
        userId: request.user.id,
        skillId,
        level,
      },
      include: {
        skill: true,
      },
    });

    return reply.status(201).send({ learningSkill });
  });

  // Remove learning skill
  fastify.delete('/learning-skills/:skillId', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Remove a learning skill from current user',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['skillId'],
        properties: {
          skillId: { type: 'string' },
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
    const { skillId } = request.params as { skillId: string };

    const learningSkill = await prisma.learningSkill.findUnique({
      where: {
        userId_skillId: {
          userId: request.user.id,
          skillId,
        },
      },
    });

    if (!learningSkill) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Learning skill not found',
      });
    }

    await prisma.learningSkill.delete({
      where: { id: learningSkill.id },
    });

    return reply.send({
      message: 'Learning skill removed successfully',
    });
  });

  // Get user's availability slots
  fastify.get('/availability', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get current user\'s availability slots',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            availabilitySlots: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  dayOfWeek: { type: 'number' },
                  startTime: { type: 'string' },
                  endTime: { type: 'string' },
                  timezone: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const availabilitySlots = await prisma.availabilitySlot.findMany({
      where: { userId: request.user.id },
      orderBy: [
        { dayOfWeek: 'asc' },
        { startTime: 'asc' },
      ],
    });

    return reply.send({ availabilitySlots });
  });

  // Add availability slot
  fastify.post('/availability', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Add an availability slot for current user',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['dayOfWeek', 'startTime', 'endTime'],
        properties: {
          dayOfWeek: { type: 'number', minimum: 0, maximum: 6 },
          startTime: { type: 'string', pattern: '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' },
          endTime: { type: 'string', pattern: '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' },
          timezone: { type: 'string' },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            availabilitySlot: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                dayOfWeek: { type: 'number' },
                startTime: { type: 'string' },
                endTime: { type: 'string' },
                timezone: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const slotData = availabilitySlotSchema.parse(request.body);

    // Validate time range
    const startMinutes = timeToMinutes(slotData.startTime);
    const endMinutes = timeToMinutes(slotData.endTime);

    if (startMinutes >= endMinutes) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'End time must be after start time',
      });
    }

    const availabilitySlot = await prisma.availabilitySlot.create({
      data: {
        userId: request.user.id,
        ...slotData,
      },
    });

    return reply.status(201).send({ availabilitySlot });
  });

  // Remove availability slot
  fastify.delete('/availability/:slotId', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Remove an availability slot from current user',
      tags: ['Users'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['slotId'],
        properties: {
          slotId: { type: 'string' },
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
    const { slotId } = request.params as { slotId: string };

    const availabilitySlot = await prisma.availabilitySlot.findFirst({
      where: {
        id: slotId,
        userId: request.user.id,
      },
    });

    if (!availabilitySlot) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Availability slot not found',
      });
    }

    await prisma.availabilitySlot.delete({
      where: { id: slotId },
    });

    return reply.send({
      message: 'Availability slot removed successfully',
    });
  });

}

// Helper function to convert time string to minutes
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}
