import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { AICoachService } from '../services/ai-coach';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth';

const coachingRequestSchema = z.object({
  skillName: z.string().min(1, 'Skill name is required'),
  userLevel: z.enum(['beginner', 'intermediate', 'advanced']),
  previousExercises: z.array(z.string()).optional(),
  userFeedback: z.string().optional(),
});

export async function aiCoachRoutes(fastify: FastifyInstance) {
  // Get AI coaching recommendations
  fastify.post('/coach', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get personalized AI coaching recommendations',
      tags: ['AI Coach'],
      security: [{ bearerAuth: [] }],
      body: {
        type: 'object',
        required: ['skillName', 'userLevel'],
        properties: {
          skillName: { type: 'string' },
          userLevel: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
          previousExercises: { type: 'array', items: { type: 'string' } },
          userFeedback: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            exercises: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  title: { type: 'string' },
                  description: { type: 'string' },
                  difficulty: { type: 'string' },
                  duration: { type: 'number' },
                  category: { type: 'string' },
                },
              },
            },
            feedback: { type: 'string' },
            nextSteps: { type: 'array', items: { type: 'string' } },
            difficulty: { type: 'string' },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { skillName, userLevel, previousExercises, userFeedback } = coachingRequestSchema.parse(request.body);

    try {
      const aiCoachService = AICoachService.getInstance();
      const coaching = await aiCoachService.getCoaching(
        skillName,
        userLevel,
        previousExercises || [],
        userFeedback
      );

      return reply.send(coaching);
    } catch (error) {
      fastify.log.error('Error getting AI coaching:', error);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to get coaching recommendations',
      });
    }
  });

  // Get available skills for coaching
  fastify.get('/skills', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get list of skills available for AI coaching',
      tags: ['AI Coach'],
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            skills: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  category: { type: 'string' },
                  description: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const skills = [
      {
        name: 'JavaScript',
        category: 'Programming',
        description: 'Modern JavaScript programming including ES6+, async/await, and modern frameworks',
      },
      {
        name: 'Python',
        category: 'Programming',
        description: 'Python programming for data science, web development, and automation',
      },
      {
        name: 'React',
        category: 'Frontend',
        description: 'React.js development with hooks, context, and modern patterns',
      },
      {
        name: 'Guitar',
        category: 'Music',
        description: 'Acoustic and electric guitar playing, chords, scales, and music theory',
      },
      {
        name: 'Cooking',
        category: 'Lifestyle',
        description: 'Culinary arts, recipe development, and cooking techniques',
      },
      {
        name: 'Photography',
        category: 'Arts',
        description: 'Digital photography, composition, lighting, and post-processing',
      },
    ];

    return reply.send({ skills });
  });

  // Get coaching history for a user
  fastify.get('/history', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get coaching history for the authenticated user',
      tags: ['AI Coach'],
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            history: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  skillName: { type: 'string' },
                  userLevel: { type: 'string' },
                  exercises: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        title: { type: 'string' },
                        completed: { type: 'boolean' },
                      },
                    },
                  },
                  feedback: { type: 'string' },
                  createdAt: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    // In a real implementation, you would store coaching history in the database
    // For now, we'll return a mock response
    const history = [
      {
        id: '1',
        skillName: 'JavaScript',
        userLevel: 'beginner',
        exercises: [
          { id: 'js-basics-1', title: 'Variables and Data Types', completed: true },
          { id: 'js-functions-1', title: 'Function Fundamentals', completed: false },
        ],
        feedback: 'Great start on your learning journey!',
        createdAt: new Date().toISOString(),
      },
    ];

    return reply.send({ history });
  });

  // Mark exercise as completed
  fastify.post('/exercises/:exerciseId/complete', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Mark an exercise as completed',
      tags: ['AI Coach'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['exerciseId'],
        properties: {
          exerciseId: { type: 'string' },
        },
      },
      body: {
        type: 'object',
        properties: {
          notes: { type: 'string' },
          difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            exerciseId: { type: 'string' },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { exerciseId } = request.params as { exerciseId: string };
    const { notes, difficulty } = request.body as { notes?: string; difficulty?: string };

    // In a real implementation, you would store this in the database
    // For now, we'll just return a success response
    return reply.send({
      message: 'Exercise marked as completed',
      exerciseId,
    });
  });
}
