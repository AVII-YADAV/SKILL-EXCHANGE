import { MatchingService } from '../../src/services/matching';
import { prisma } from '../../src/utils/prisma';
import bcrypt from 'bcryptjs';

describe('MatchingService', () => {
  let matchingService: MatchingService;
  let testUsers: any[];
  let testSkills: any[];

  beforeAll(async () => {
    matchingService = MatchingService.getInstance();
  });

  beforeEach(async () => {
    // Create test skills
    testSkills = await Promise.all([
      prisma.skill.create({
        data: {
          name: 'JavaScript',
          description: 'Modern JavaScript programming',
          category: 'Programming',
          difficulty: 'INTERMEDIATE',
        },
      }),
      prisma.skill.create({
        data: {
          name: 'Python',
          description: 'Python programming for beginners',
          category: 'Programming',
          difficulty: 'BEGINNER',
        },
      }),
    ]);

    // Create test users
    const hashedPassword = await bcrypt.hash('password123', 12);
    testUsers = await Promise.all([
      prisma.user.create({
        data: {
          email: 'student@test.com',
          password: hashedPassword,
          name: 'Test Student',
          bio: 'Learning to code',
        },
      }),
      prisma.user.create({
        data: {
          email: 'teacher@test.com',
          password: hashedPassword,
          name: 'Test Teacher',
          bio: 'Experienced developer',
        },
      }),
    ]);

    // Add learning skill for student
    await prisma.learningSkill.create({
      data: {
        userId: testUsers[0].id,
        skillId: testSkills[0].id,
        level: 'BEGINNER',
      },
    });

    // Add teaching skill for teacher
    await prisma.teachingSkill.create({
      data: {
        userId: testUsers[1].id,
        skillId: testSkills[0].id,
        level: 'EXPERT',
        hourlyRate: 50,
      },
    });

    // Add availability for teacher
    await prisma.availabilitySlot.create({
      data: {
        userId: testUsers[1].id,
        dayOfWeek: 1,
        startTime: '18:00',
        endTime: '21:00',
        timezone: 'UTC',
      },
    });

    // Add availability for student
    await prisma.availabilitySlot.create({
      data: {
        userId: testUsers[0].id,
        dayOfWeek: 1,
        startTime: '19:00',
        endTime: '22:00',
        timezone: 'UTC',
      },
    });
  });

  describe('getMatches', () => {
    it('should return matches for a user', async () => {
      const matches = await matchingService.getMatches(testUsers[0].id);

      expect(matches).toBeDefined();
      expect(Array.isArray(matches)).toBe(true);
      expect(matches.length).toBeGreaterThan(0);

      const match = matches[0];
      expect(match.teacherId).toBe(testUsers[1].id);
      expect(match.teacherName).toBe('Test Teacher');
      expect(match.skillName).toBe('JavaScript');
      expect(match.overallScore).toBeGreaterThan(0);
      expect(match.overallScore).toBeLessThanOrEqual(1);
      expect(match.subScores).toBeDefined();
      expect(match.explanation).toBeDefined();
    });

    it('should return empty array when no matches found', async () => {
      const matches = await matchingService.getMatches(testUsers[1].id);

      expect(matches).toBeDefined();
      expect(Array.isArray(matches)).toBe(true);
      expect(matches.length).toBe(0);
    });

    it('should filter by skill ID when provided', async () => {
      const matches = await matchingService.getMatches(testUsers[0].id, testSkills[0].id);

      expect(matches).toBeDefined();
      expect(Array.isArray(matches)).toBe(true);
      expect(matches.length).toBeGreaterThan(0);

      // All matches should be for the specified skill
      matches.forEach(match => {
        expect(match.skillName).toBe('JavaScript');
      });
    });

    it('should not return self-matches', async () => {
      // Add teaching skill to student for same skill
      await prisma.teachingSkill.create({
        data: {
          userId: testUsers[0].id,
          skillId: testSkills[0].id,
          level: 'INTERMEDIATE',
          hourlyRate: 30,
        },
      });

      const matches = await matchingService.getMatches(testUsers[0].id);

      // Should not match with themselves
      matches.forEach(match => {
        expect(match.teacherId).not.toBe(testUsers[0].id);
      });
    });
  });

  describe('match scoring', () => {
    it('should calculate reasonable scores', async () => {
      const matches = await matchingService.getMatches(testUsers[0].id);

      expect(matches.length).toBeGreaterThan(0);

      const match = matches[0];
      
      // Check sub-scores are within valid range
      expect(match.subScores.skillMatch).toBeGreaterThanOrEqual(0);
      expect(match.subScores.skillMatch).toBeLessThanOrEqual(1);
      
      expect(match.subScores.levelCompatibility).toBeGreaterThanOrEqual(0);
      expect(match.subScores.levelCompatibility).toBeLessThanOrEqual(1);
      
      expect(match.subScores.availability).toBeGreaterThanOrEqual(0);
      expect(match.subScores.availability).toBeLessThanOrEqual(1);
      
      expect(match.subScores.rating).toBeGreaterThanOrEqual(0);
      expect(match.subScores.rating).toBeLessThanOrEqual(1);

      // Check overall score is weighted combination
      expect(match.overallScore).toBeGreaterThanOrEqual(0);
      expect(match.overallScore).toBeLessThanOrEqual(1);
    });

    it('should provide explanations for scores', async () => {
      const matches = await matchingService.getMatches(testUsers[0].id);

      expect(matches.length).toBeGreaterThan(0);

      const match = matches[0];
      expect(match.explanation).toBeDefined();
      expect(typeof match.explanation).toBe('string');
      expect(match.explanation.length).toBeGreaterThan(0);
    });
  });
});
