import { logger } from '../utils/logger';

interface Exercise {
  id: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  duration: number; // in minutes
  category: string;
}

interface CoachingResponse {
  exercises: Exercise[];
  feedback: string;
  nextSteps: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export class AICoachService {
  private static instance: AICoachService;
  private exerciseLibrary: Map<string, Exercise[]> = new Map();

  static getInstance(): AICoachService {
    if (!AICoachService.instance) {
      AICoachService.instance = new AICoachService();
    }
    return AICoachService.instance;
  }

  constructor() {
    this.initializeExerciseLibrary();
  }

  async getCoaching(
    skillName: string,
    userLevel: string,
    previousExercises: string[] = [],
    userFeedback?: string
  ): Promise<CoachingResponse> {
    try {
      if (process.env.OPENAI_API_KEY) {
        return await this.getOpenAICoaching(skillName, userLevel, previousExercises, userFeedback);
      } else {
        return this.getFallbackCoaching(skillName, userLevel, previousExercises, userFeedback);
      }
    } catch (error) {
      logger.error('AI Coach error, falling back to rule-based coaching:', error);
      return this.getFallbackCoaching(skillName, userLevel, previousExercises, userFeedback);
    }
  }

  private async getOpenAICoaching(
    skillName: string,
    userLevel: string,
    previousExercises: string[],
    userFeedback?: string
  ): Promise<CoachingResponse> {
    const { OpenAI } = await import('openai');
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const prompt = this.buildOpenAIPrompt(skillName, userLevel, previousExercises, userFeedback);

    const response = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 1000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    return this.parseOpenAIResponse(content, skillName);
  }

  private buildOpenAIPrompt(
    skillName: string,
    userLevel: string,
    previousExercises: string[],
    userFeedback?: string
  ): string {
    return `You are an expert coach for learning ${skillName}. The student is at ${userLevel} level.

Previous exercises completed: ${previousExercises.join(', ') || 'None'}
Student feedback: ${userFeedback || 'None'}

Provide a coaching response in the following JSON format:
{
  "exercises": [
    {
      "id": "unique-id",
      "title": "Exercise Title",
      "description": "Detailed description of the exercise",
      "difficulty": "beginner|intermediate|advanced",
      "duration": 30,
      "category": "practice|theory|project"
    }
  ],
  "feedback": "Encouraging feedback based on progress",
  "nextSteps": ["Step 1", "Step 2", "Step 3"],
  "difficulty": "beginner|intermediate|advanced"
}

Provide 3-5 exercises that are appropriate for the student's level and build upon previous work. Include a mix of practice, theory, and project-based exercises.`;
  }

  private parseOpenAIResponse(content: string, skillName: string): CoachingResponse {
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          exercises: parsed.exercises || [],
          feedback: parsed.feedback || 'Great progress! Keep up the good work.',
          nextSteps: parsed.nextSteps || ['Continue practicing', 'Review fundamentals'],
          difficulty: parsed.difficulty || 'beginner',
        };
      }
    } catch (error) {
      logger.error('Failed to parse OpenAI response:', error);
    }

    // Fallback if parsing fails
    return this.getFallbackCoaching(skillName, 'beginner', [], undefined);
  }

  private getFallbackCoaching(
    skillName: string,
    userLevel: string,
    previousExercises: string[],
    userFeedback?: string
  ): CoachingResponse {
    const exercises = this.getExercisesForSkill(skillName, userLevel);
    const feedback = this.generateFeedback(userLevel, previousExercises.length, userFeedback);
    const nextSteps = this.generateNextSteps(userLevel, skillName);

    return {
      exercises,
      feedback,
      nextSteps,
      difficulty: userLevel as 'beginner' | 'intermediate' | 'advanced',
    };
  }

  private getExercisesForSkill(skillName: string, level: string): Exercise[] {
    const exercises = this.exerciseLibrary.get(skillName.toLowerCase()) || [];
    const levelExercises = exercises.filter(ex => ex.difficulty === level);
    
    if (levelExercises.length === 0) {
      return this.getGenericExercises(level);
    }

    // Return 3-4 exercises
    return levelExercises.slice(0, Math.min(4, levelExercises.length));
  }

  private getGenericExercises(level: string): Exercise[] {
    const genericExercises: Exercise[] = [
      {
        id: 'practice-1',
        title: 'Daily Practice Session',
        description: 'Dedicate 30 minutes to focused practice of fundamental techniques.',
        difficulty: level as 'beginner' | 'intermediate' | 'advanced',
        duration: 30,
        category: 'practice',
      },
      {
        id: 'theory-1',
        title: 'Concept Review',
        description: 'Review and understand the core concepts related to your current level.',
        difficulty: level as 'beginner' | 'intermediate' | 'advanced',
        duration: 20,
        category: 'theory',
      },
      {
        id: 'project-1',
        title: 'Mini Project',
        description: 'Apply your skills in a small project to reinforce learning.',
        difficulty: level as 'beginner' | 'intermediate' | 'advanced',
        duration: 60,
        category: 'project',
      },
    ];

    return genericExercises;
  }

  private generateFeedback(level: string, completedCount: number, userFeedback?: string): string {
    const feedbacks = {
      beginner: [
        'Great start on your learning journey!',
        'You\'re building a solid foundation.',
        'Keep practicing the basics - they\'re essential!',
        'Consistency is key at this stage.',
      ],
      intermediate: [
        'You\'re making excellent progress!',
        'Your skills are developing nicely.',
        'You\'re ready for more challenging exercises.',
        'Great work on advancing your abilities.',
      ],
      advanced: [
        'Impressive skill level!',
        'You\'re mastering complex concepts.',
        'You\'re ready to tackle advanced challenges.',
        'Excellent work on refining your expertise.',
      ],
    };

    const levelFeedbacks = feedbacks[level as keyof typeof feedbacks] || feedbacks.beginner;
    const baseFeedback = levelFeedbacks[Math.floor(Math.random() * levelFeedbacks.length)];

    if (userFeedback) {
      return `${baseFeedback} I noticed you mentioned: "${userFeedback}". This shows good self-awareness in your learning process.`;
    }

    if (completedCount > 0) {
      return `${baseFeedback} You've completed ${completedCount} exercises - that's great consistency!`;
    }

    return baseFeedback;
  }

  private generateNextSteps(level: string, skillName: string): string[] {
    const steps = {
      beginner: [
        'Practice daily for at least 30 minutes',
        'Focus on mastering fundamental techniques',
        'Don\'t rush - build a strong foundation',
        'Ask questions when you\'re stuck',
      ],
      intermediate: [
        'Challenge yourself with more complex exercises',
        'Start working on personal projects',
        'Seek feedback from more experienced practitioners',
        'Explore advanced concepts gradually',
      ],
      advanced: [
        'Mentor others to reinforce your knowledge',
        'Contribute to the community',
        'Push your boundaries with challenging projects',
        'Stay updated with latest developments',
      ],
    };

    return steps[level as keyof typeof steps] || steps.beginner;
  }

  private initializeExerciseLibrary(): void {
    // Programming exercises
    this.exerciseLibrary.set('javascript', [
      {
        id: 'js-basics-1',
        title: 'Variables and Data Types',
        description: 'Practice declaring variables and understanding different data types in JavaScript.',
        difficulty: 'beginner',
        duration: 30,
        category: 'practice',
      },
      {
        id: 'js-functions-1',
        title: 'Function Fundamentals',
        description: 'Write functions to solve common programming problems.',
        difficulty: 'beginner',
        duration: 45,
        category: 'practice',
      },
      {
        id: 'js-dom-1',
        title: 'DOM Manipulation',
        description: 'Practice selecting and modifying HTML elements with JavaScript.',
        difficulty: 'intermediate',
        duration: 60,
        category: 'project',
      },
      {
        id: 'js-async-1',
        title: 'Async Programming',
        description: 'Work with promises, async/await, and handle asynchronous operations.',
        difficulty: 'advanced',
        duration: 90,
        category: 'practice',
      },
    ]);

    // Guitar exercises
    this.exerciseLibrary.set('guitar', [
      {
        id: 'guitar-chords-1',
        title: 'Basic Chord Practice',
        description: 'Practice transitioning between basic open chords (C, G, D, A, E).',
        difficulty: 'beginner',
        duration: 30,
        category: 'practice',
      },
      {
        id: 'guitar-strumming-1',
        title: 'Strumming Patterns',
        description: 'Practice different strumming patterns and rhythm exercises.',
        difficulty: 'beginner',
        duration: 45,
        category: 'practice',
      },
      {
        id: 'guitar-scales-1',
        title: 'Major Scale Practice',
        description: 'Learn and practice the major scale in different positions.',
        difficulty: 'intermediate',
        duration: 60,
        category: 'practice',
      },
      {
        id: 'guitar-solo-1',
        title: 'Solo Improvisation',
        description: 'Practice soloing over backing tracks using pentatonic scales.',
        difficulty: 'advanced',
        duration: 90,
        category: 'project',
      },
    ]);

    // Cooking exercises
    this.exerciseLibrary.set('cooking', [
      {
        id: 'cooking-knife-1',
        title: 'Knife Skills',
        description: 'Practice basic knife cuts: julienne, brunoise, and chiffonade.',
        difficulty: 'beginner',
        duration: 45,
        category: 'practice',
      },
      {
        id: 'cooking-sauces-1',
        title: 'Basic Sauces',
        description: 'Learn to make classic sauces: béchamel, velouté, and tomato sauce.',
        difficulty: 'intermediate',
        duration: 60,
        category: 'practice',
      },
      {
        id: 'cooking-baking-1',
        title: 'Bread Making',
        description: 'Practice making different types of bread from scratch.',
        difficulty: 'intermediate',
        duration: 120,
        category: 'project',
      },
      {
        id: 'cooking-plating-1',
        title: 'Food Plating',
        description: 'Learn advanced plating techniques and presentation skills.',
        difficulty: 'advanced',
        duration: 90,
        category: 'practice',
      },
    ]);
  }
}
