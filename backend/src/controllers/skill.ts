import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { prisma } from '../utils/prisma';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth';

const createSkillSchema = z.object({
  name: z.string().min(1, 'Skill name is required'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  category: z.string().min(1, 'Category is required'),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']),
});

const updateSkillSchema = z.object({
  name: z.string().min(1, 'Skill name is required').optional(),
  description: z.string().min(10, 'Description must be at least 10 characters').optional(),
  category: z.string().min(1, 'Category is required').optional(),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']).optional(),
});

export async function skillRoutes(fastify: FastifyInstance) {
  // Get all skills
  fastify.get('/', {
    schema: {
      description: 'Get all available skills',
      tags: ['Skills'],
      querystring: {
        type: 'object',
        properties: {
          category: { type: 'string' },
          difficulty: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'] },
          search: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            skills: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  name: { type: 'string' },
                  description: { type: 'string' },
                  category: { type: 'string' },
                  difficulty: { type: 'string' },
                  createdAt: { type: 'string' },
                  updatedAt: { type: 'string' },
                },
              },
            },
            total: { type: 'number' },
          },
        },
      },
    },
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { category, difficulty, search } = request.query as {
      category?: string;
      difficulty?: string;
      search?: string;
    };

    const where: any = {};

    if (category) {
      where.category = category;
    }

    if (difficulty) {
      where.difficulty = difficulty;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
      ];
    }

    const skills = await prisma.skill.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return reply.send({
      skills,
      total: skills.length,
    });
  });

  // Get skill by ID
  fastify.get('/:id', {
    schema: {
      description: 'Get a specific skill by ID',
      tags: ['Skills'],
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
            skill: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                description: { type: 'string' },
                category: { type: 'string' },
                difficulty: { type: 'string' },
                createdAt: { type: 'string' },
                updatedAt: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };

    const skill = await prisma.skill.findUnique({
      where: { id },
    });

    if (!skill) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Skill not found',
      });
    }

    return reply.send({ skill });
  });

  // Create new skill (admin only)
  fastify.post('/', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Create a new skill (admin only)',
      tags: ['Skills'],
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['name', 'description', 'category', 'difficulty'],
        properties: {
          name: { type: 'string', minLength: 1 },
          description: { type: 'string', minLength: 10 },
          category: { type: 'string', minLength: 1 },
          difficulty: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'] },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            skill: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                description: { type: 'string' },
                category: { type: 'string' },
                difficulty: { type: 'string' },
                createdAt: { type: 'string' },
                updatedAt: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const skillData = createSkillSchema.parse(request.body);

    // Check if skill already exists
    const existingSkill = await prisma.skill.findUnique({
      where: { name: skillData.name },
    });

    if (existingSkill) {
      return reply.status(409).send({
        error: 'Conflict',
        message: 'Skill with this name already exists',
      });
    }

    const skill = await prisma.skill.create({
      data: skillData,
    });

    return reply.status(201).send({ skill });
  });

  // Update skill (admin only)
  fastify.put('/:id', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Update a skill (admin only)',
      tags: ['Skills'],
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
        properties: {
          name: { type: 'string', minLength: 1 },
          description: { type: 'string', minLength: 10 },
          category: { type: 'string', minLength: 1 },
          difficulty: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'] },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            skill: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                description: { type: 'string' },
                category: { type: 'string' },
                difficulty: { type: 'string' },
                createdAt: { type: 'string' },
                updatedAt: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };
    const updateData = updateSkillSchema.parse(request.body);

    // Check if skill exists
    const existingSkill = await prisma.skill.findUnique({
      where: { id },
    });

    if (!existingSkill) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Skill not found',
      });
    }

    // Check if name is being updated and if it conflicts
    if (updateData.name && updateData.name !== existingSkill.name) {
      const nameConflict = await prisma.skill.findUnique({
        where: { name: updateData.name },
      });

      if (nameConflict) {
        return reply.status(409).send({
          error: 'Conflict',
          message: 'Skill with this name already exists',
        });
      }
    }

    const skill = await prisma.skill.update({
      where: { id },
      data: updateData,
    });

    return reply.send({ skill });
  });

  // Delete skill (admin only)
  fastify.delete('/:id', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Delete a skill (admin only)',
      tags: ['Skills'],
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
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { id } = request.params as { id: string };

    // Check if skill exists
    const skill = await prisma.skill.findUnique({
      where: { id },
    });

    if (!skill) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Skill not found',
      });
    }

    // Check if skill is being used
    const teachingSkillsCount = await prisma.teachingSkill.count({
      where: { skillId: id },
    });

    const learningSkillsCount = await prisma.learningSkill.count({
      where: { skillId: id },
    });

    if (teachingSkillsCount > 0 || learningSkillsCount > 0) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Cannot delete skill that is being used by users',
      });
    }

    await prisma.skill.delete({
      where: { id },
    });

    return reply.send({
      message: 'Skill deleted successfully',
    });
  });

  // Get skill categories
  fastify.get('/categories/list', {
    schema: {
      description: 'Get all available skill categories',
      tags: ['Skills'],
      response: {
        200: {
          type: 'object',
          properties: {
            categories: {
              type: 'array',
              items: { type: 'string' },
            },
          },
        },
      },
    },
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const categories = await prisma.skill.findMany({
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    });

    const categoryList = categories.map(c => c.category);

    return reply.send({ categories: categoryList });
  });

  // Get skills by category
  fastify.get('/categories/:category', {
    schema: {
      description: 'Get all skills in a specific category',
      tags: ['Skills'],
      params: {
        type: 'object',
        required: ['category'],
        properties: {
          category: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            skills: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  name: { type: 'string' },
                  description: { type: 'string' },
                  category: { type: 'string' },
                  difficulty: { type: 'string' },
                  createdAt: { type: 'string' },
                  updatedAt: { type: 'string' },
                },
              },
            },
            total: { type: 'number' },
          },
        },
      },
    },
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const { category } = request.params as { category: string };

    const skills = await prisma.skill.findMany({
      where: { category },
      orderBy: { name: 'asc' },
    });

    return reply.send({
      skills,
      total: skills.length,
    });
  });
}
