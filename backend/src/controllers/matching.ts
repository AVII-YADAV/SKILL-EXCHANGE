import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { MatchingService } from '../services/matching';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth';

const getMatchesSchema = z.object({
  suggestForUserId: z.string().min(1, 'User ID is required'),
  skillId: z.string().optional(),
});

export async function matchingRoutes(fastify: FastifyInstance) {
  // Get matches for a user
  fastify.get('/', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get teacher matches for a user',
      tags: ['Matching'],
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        required: ['suggestForUserId'],
        properties: {
          suggestForUserId: { type: 'string' },
          skillId: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            matches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  teacherId: { type: 'string' },
                  teacherName: { type: 'string' },
                  skillName: { type: 'string' },
                  teacherLevel: { type: 'string' },
                  hourlyRate: { type: 'number' },
                  overallScore: { type: 'number' },
                  subScores: {
                    type: 'object',
                    properties: {
                      skillMatch: { type: 'number' },
                      levelCompatibility: { type: 'number' },
                      availability: { type: 'number' },
                      rating: { type: 'number' },
                    },
                  },
                  explanation: { type: 'string' },
                },
              },
            },
            total: { type: 'number' },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { suggestForUserId, skillId } = getMatchesSchema.parse(request.query);

    // Check if user is requesting matches for themselves or has permission
    if (request.user.id !== suggestForUserId) {
      return reply.status(403).send({
        error: 'Forbidden',
        message: 'You can only get matches for yourself',
      });
    }

    try {
      const matchingService = MatchingService.getInstance();
      const matches = await matchingService.getMatches(suggestForUserId, skillId);

      return reply.send({
        matches,
        total: matches.length,
      });
    } catch (error) {
      fastify.log.error('Error getting matches:', error);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to get matches',
      });
    }
  });

  // Get match details for a specific teacher
  fastify.get('/:teacherId', {
    preHandler: authMiddleware.authenticate,
    schema: {
      description: 'Get detailed match information for a specific teacher',
      tags: ['Matching'],
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        required: ['teacherId'],
        properties: {
          teacherId: { type: 'string' },
        },
      },
      querystring: {
        type: 'object',
        required: ['suggestForUserId'],
        properties: {
          suggestForUserId: { type: 'string' },
          skillId: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            match: {
              type: 'object',
              properties: {
                teacherId: { type: 'string' },
                teacherName: { type: 'string' },
                skillName: { type: 'string' },
                teacherLevel: { type: 'string' },
                hourlyRate: { type: 'number' },
                overallScore: { type: 'number' },
                subScores: {
                  type: 'object',
                  properties: {
                    skillMatch: { type: 'number' },
                    levelCompatibility: { type: 'number' },
                    availability: { type: 'number' },
                    rating: { type: 'number' },
                  },
                },
                explanation: { type: 'string' },
              },
            },
          },
        },
      },
    },
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    const { teacherId } = request.params as { teacherId: string };
    const { suggestForUserId, skillId } = getMatchesSchema.parse(request.query);

    // Check if user is requesting matches for themselves
    if (request.user.id !== suggestForUserId) {
      return reply.status(403).send({
        error: 'Forbidden',
        message: 'You can only get matches for yourself',
      });
    }

    try {
      const matchingService = MatchingService.getInstance();
      const matches = await matchingService.getMatches(suggestForUserId, skillId);
      
      const match = matches.find(m => m.teacherId === teacherId);
      
      if (!match) {
        return reply.status(404).send({
          error: 'Not Found',
          message: 'Match not found',
        });
      }

      return reply.send({ match });
    } catch (error) {
      fastify.log.error('Error getting match details:', error);
      return reply.status(500).send({
        error: 'Internal Server Error',
        message: 'Failed to get match details',
      });
    }
  });
}
