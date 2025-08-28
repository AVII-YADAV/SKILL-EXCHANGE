import { prisma } from '../utils/prisma';
import { logger } from '../utils/logger';

interface MatchScore {
  teacherId: string;
  teacherName: string;
  skillName: string;
  teacherLevel: string;
  hourlyRate: number;
  overallScore: number;
  subScores: {
    skillMatch: number;
    levelCompatibility: number;
    availability: number;
    rating: number;
  };
  explanation: string;
}

interface TFIDFVector {
  [key: string]: number;
}

export class MatchingService {
  private static instance: MatchingService;
  private tfidfCache: Map<string, TFIDFVector> = new Map();
  private skillVectors: Map<string, TFIDFVector> = new Map();

  static getInstance(): MatchingService {
    if (!MatchingService.instance) {
      MatchingService.instance = new MatchingService();
    }
    return MatchingService.instance;
  }

  async getMatches(suggestForUserId: string, skillId?: string): Promise<MatchScore[]> {
    try {
      // Get user's learning skills
      const userLearningSkills = await prisma.learningSkill.findMany({
        where: { userId: suggestForUserId },
        include: {
          skill: true,
        },
      });

      if (userLearningSkills.length === 0) {
        return [];
      }

      const matches: MatchScore[] = [];

      for (const learningSkill of userLearningSkills) {
        if (skillId && learningSkill.skillId !== skillId) {
          continue;
        }

        // Find teachers for this skill
        const teachingSkills = await prisma.teachingSkill.findMany({
          where: { skillId: learningSkill.skillId },
          include: {
            user: {
              include: {
                availabilitySlots: true,
                receivedRatings: true,
              },
            },
            skill: true,
          },
        });

        for (const teachingSkill of teachingSkills) {
          if (teachingSkill.userId === suggestForUserId) {
            continue; // Skip self-matching
          }

          const score = await this.calculateMatchScore(
            learningSkill,
            teachingSkill,
            suggestForUserId
          );

          matches.push(score);
        }
      }

      // Sort by overall score (descending)
      return matches.sort((a, b) => b.overallScore - a.overallScore);
    } catch (error) {
      logger.error('Error getting matches:', error);
      throw new Error('Failed to get matches');
    }
  }

  private async calculateMatchScore(
    learningSkill: any,
    teachingSkill: any,
    userId: string
  ): Promise<MatchScore> {
    const skillMatch = await this.calculateSkillMatch(learningSkill, teachingSkill);
    const levelCompatibility = this.calculateLevelCompatibility(learningSkill, teachingSkill);
    const availability = await this.calculateAvailabilityScore(teachingSkill.userId, userId);
    const rating = this.calculateRatingScore(teachingSkill.user.receivedRatings);

    const overallScore = (
      skillMatch * 0.4 +
      levelCompatibility * 0.3 +
      availability * 0.2 +
      rating * 0.1
    );

    const explanation = this.generateExplanation({
      skillMatch,
      levelCompatibility,
      availability,
      rating,
      learningSkill,
      teachingSkill,
    });

    return {
      teacherId: teachingSkill.userId,
      teacherName: teachingSkill.user.name,
      skillName: teachingSkill.skill.name,
      teacherLevel: teachingSkill.level,
      hourlyRate: teachingSkill.hourlyRate,
      overallScore: Math.round(overallScore * 100) / 100,
      subScores: {
        skillMatch: Math.round(skillMatch * 100) / 100,
        levelCompatibility: Math.round(levelCompatibility * 100) / 100,
        availability: Math.round(availability * 100) / 100,
        rating: Math.round(rating * 100) / 100,
      },
      explanation,
    };
  }

  private async calculateSkillMatch(learningSkill: any, teachingSkill: any): Promise<number> {
    if (process.env.OPENAI_API_KEY) {
      return this.calculateSkillMatchWithOpenAI(learningSkill, teachingSkill);
    } else {
      return this.calculateSkillMatchWithTFIDF(learningSkill, teachingSkill);
    }
  }

  private async calculateSkillMatchWithOpenAI(learningSkill: any, teachingSkill: any): Promise<number> {
    try {
      const { OpenAI } = await import('openai');
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });

      const prompt = `Rate the compatibility between a student wanting to learn "${learningSkill.skill.name}" (${learningSkill.skill.description}) and a teacher offering "${teachingSkill.skill.name}" (${teachingSkill.skill.description}) at ${teachingSkill.level} level.

Consider:
- How well the teacher's expertise matches the student's learning goals
- Whether the teacher's level is appropriate for the student's needs
- The relevance of the skill descriptions

Return only a number between 0 and 1, where 1 is a perfect match.`;

      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
        max_tokens: 10,
      });

      const score = parseFloat(response.choices[0]?.message?.content || '0.5');
      return Math.max(0, Math.min(1, score));
    } catch (error) {
      logger.error('OpenAI skill matching failed, falling back to TF-IDF:', error);
      return this.calculateSkillMatchWithTFIDF(learningSkill, teachingSkill);
    }
  }

  private async calculateSkillMatchWithTFIDF(learningSkill: any, teachingSkill: any): Promise<number> {
    const learningVector = await this.getTFIDFVector(learningSkill.skill.description);
    const teachingVector = await this.getTFIDFVector(teachingSkill.skill.description);

    const cosineSimilarity = this.calculateCosineSimilarity(learningVector, teachingVector);
    return cosineSimilarity;
  }

  private async getTFIDFVector(text: string): Promise<TFIDFVector> {
    const cacheKey = text.toLowerCase().trim();
    
    if (this.tfidfCache.has(cacheKey)) {
      return this.tfidfCache.get(cacheKey)!;
    }

    // Simple TF-IDF implementation
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 2);

    const wordFreq: { [key: string]: number } = {};
    words.forEach(word => {
      wordFreq[word] = (wordFreq[word] || 0) + 1;
    });

    // Normalize by document length
    const docLength = words.length;
    const vector: TFIDFVector = {};
    
    Object.entries(wordFreq).forEach(([word, freq]) => {
      vector[word] = freq / docLength;
    });

    this.tfidfCache.set(cacheKey, vector);
    return vector;
  }

  private calculateCosineSimilarity(vec1: TFIDFVector, vec2: TFIDFVector): number {
    const allWords = new Set([...Object.keys(vec1), ...Object.keys(vec2)]);
    
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    allWords.forEach(word => {
      const val1 = vec1[word] || 0;
      const val2 = vec2[word] || 0;
      
      dotProduct += val1 * val2;
      norm1 += val1 * val1;
      norm2 += val2 * val2;
    });

    if (norm1 === 0 || norm2 === 0) {
      return 0;
    }

    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  }

  private calculateLevelCompatibility(learningSkill: any, teachingSkill: any): number {
    const levelOrder = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'];
    const studentLevelIndex = levelOrder.indexOf(learningSkill.level);
    const teacherLevelIndex = levelOrder.indexOf(teachingSkill.level);

    // Perfect match when teacher is 1-2 levels above student
    const levelDiff = teacherLevelIndex - studentLevelIndex;
    
    if (levelDiff === 1 || levelDiff === 2) {
      return 1.0;
    } else if (levelDiff === 0) {
      return 0.8;
    } else if (levelDiff === 3) {
      return 0.6;
    } else if (levelDiff < 0) {
      return 0.3; // Teacher below student level
    } else {
      return 0.1; // Too far apart
    }
  }

  private async calculateAvailabilityScore(teacherId: string, studentId: string): Promise<number> {
    const teacherSlots = await prisma.availabilitySlot.findMany({
      where: { userId: teacherId },
    });

    const studentSlots = await prisma.availabilitySlot.findMany({
      where: { userId: studentId },
    });

    if (teacherSlots.length === 0 || studentSlots.length === 0) {
      return 0.1; // No availability overlap
    }

    let overlapCount = 0;
    let totalTeacherSlots = teacherSlots.length;

    for (const teacherSlot of teacherSlots) {
      for (const studentSlot of studentSlots) {
        if (teacherSlot.dayOfWeek === studentSlot.dayOfWeek) {
          // Check time overlap
          const teacherStart = this.timeToMinutes(teacherSlot.startTime);
          const teacherEnd = this.timeToMinutes(teacherSlot.endTime);
          const studentStart = this.timeToMinutes(studentSlot.startTime);
          const studentEnd = this.timeToMinutes(studentSlot.endTime);

          if (teacherStart < studentEnd && teacherEnd > studentStart) {
            overlapCount++;
            break;
          }
        }
      }
    }

    return overlapCount / totalTeacherSlots;
  }

  private timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private calculateRatingScore(ratings: any[]): number {
    if (ratings.length === 0) {
      return 0.5; // Neutral score for no ratings
    }

    const averageRating = ratings.reduce((sum, rating) => sum + rating.rating, 0) / ratings.length;
    return averageRating / 5; // Normalize to 0-1
  }

  private generateExplanation(scores: any): string {
    const { skillMatch, levelCompatibility, availability, rating } = scores.subScores;
    
    const explanations = [];
    
    if (skillMatch > 0.8) {
      explanations.push('Excellent skill match');
    } else if (skillMatch > 0.6) {
      explanations.push('Good skill compatibility');
    } else {
      explanations.push('Moderate skill match');
    }

    if (levelCompatibility > 0.8) {
      explanations.push('Perfect level alignment');
    } else if (levelCompatibility > 0.6) {
      explanations.push('Suitable skill level');
    } else {
      explanations.push('Level mismatch');
    }

    if (availability > 0.7) {
      explanations.push('Great availability overlap');
    } else if (availability > 0.3) {
      explanations.push('Some availability overlap');
    } else {
      explanations.push('Limited availability');
    }

    if (rating > 0.8) {
      explanations.push('Highly rated teacher');
    } else if (rating > 0.6) {
      explanations.push('Well-rated teacher');
    } else {
      explanations.push('New teacher');
    }

    return explanations.join(', ');
  }
}
