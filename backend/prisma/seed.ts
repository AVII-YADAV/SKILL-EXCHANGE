import { PrismaClient, SkillDifficulty, SkillLevel } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Clear existing data
  await prisma.creditTransaction.deleteMany();
  await prisma.rating.deleteMany();
  await prisma.session.deleteMany();
  await prisma.availabilitySlot.deleteMany();
  await prisma.learningSkill.deleteMany();
  await prisma.teachingSkill.deleteMany();
  await prisma.user.deleteMany();
  await prisma.skill.deleteMany();

  // Create skills
  const skills = await Promise.all([
    prisma.skill.create({
      data: {
        name: 'JavaScript',
        description: 'Modern JavaScript programming including ES6+, async/await, and modern frameworks',
        category: 'Programming',
        difficulty: SkillDifficulty.INTERMEDIATE,
      },
    }),
    prisma.skill.create({
      data: {
        name: 'Python',
        description: 'Python programming for data science, web development, and automation',
        category: 'Programming',
        difficulty: SkillDifficulty.BEGINNER,
      },
    }),
    prisma.skill.create({
      data: {
        name: 'React',
        description: 'React.js development with hooks, context, and modern patterns',
        category: 'Frontend',
        difficulty: SkillDifficulty.INTERMEDIATE,
      },
    }),
    prisma.skill.create({
      data: {
        name: 'Guitar',
        description: 'Acoustic and electric guitar playing, chords, scales, and music theory',
        category: 'Music',
        difficulty: SkillDifficulty.BEGINNER,
      },
    }),
    prisma.skill.create({
      data: {
        name: 'Cooking',
        description: 'Culinary arts, recipe development, and cooking techniques',
        category: 'Lifestyle',
        difficulty: SkillDifficulty.BEGINNER,
      },
    }),
    prisma.skill.create({
      data: {
        name: 'Photography',
        description: 'Digital photography, composition, lighting, and post-processing',
        category: 'Arts',
        difficulty: SkillDifficulty.INTERMEDIATE,
      },
    }),
  ]);

  console.log('✅ Created skills:', skills.map(s => s.name));

  // Create users with hashed passwords
  const hashedPassword = await bcrypt.hash('password123', 12);

  const users = await Promise.all([
    prisma.user.create({
      data: {
        email: 'alice@example.com',
        password: hashedPassword,
        name: 'Alice Johnson',
        bio: 'Full-stack developer with 5 years of experience. Passionate about teaching and learning.',
        avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
        creditBalance: 150,
      },
    }),
    prisma.user.create({
      data: {
        email: 'bob@example.com',
        password: hashedPassword,
        name: 'Bob Smith',
        bio: 'Music teacher and guitarist. Love sharing the joy of music with others.',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
        creditBalance: 200,
      },
    }),
    prisma.user.create({
      data: {
        email: 'carol@example.com',
        password: hashedPassword,
        name: 'Carol Davis',
        bio: 'Photographer and cooking enthusiast. Always excited to learn new skills!',
        avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
        creditBalance: 100,
      },
    }),
  ]);

  console.log('✅ Created users:', users.map(u => u.name));

  // Create teaching skills
  const teachingSkills = await Promise.all([
    // Alice teaches JavaScript and React
    prisma.teachingSkill.create({
      data: {
        userId: users[0].id,
        skillId: skills[0].id, // JavaScript
        level: SkillLevel.EXPERT,
        hourlyRate: 50,
      },
    }),
    prisma.teachingSkill.create({
      data: {
        userId: users[0].id,
        skillId: skills[2].id, // React
        level: SkillLevel.ADVANCED,
        hourlyRate: 45,
      },
    }),
    // Bob teaches Guitar
    prisma.teachingSkill.create({
      data: {
        userId: users[1].id,
        skillId: skills[3].id, // Guitar
        level: SkillLevel.EXPERT,
        hourlyRate: 40,
      },
    }),
    // Carol teaches Cooking and Photography
    prisma.teachingSkill.create({
      data: {
        userId: users[2].id,
        skillId: skills[4].id, // Cooking
        level: SkillLevel.ADVANCED,
        hourlyRate: 35,
      },
    }),
    prisma.teachingSkill.create({
      data: {
        userId: users[2].id,
        skillId: skills[5].id, // Photography
        level: SkillLevel.INTERMEDIATE,
        hourlyRate: 30,
      },
    }),
  ]);

  console.log('✅ Created teaching skills');

  // Create learning skills
  const learningSkills = await Promise.all([
    // Alice wants to learn Guitar
    prisma.learningSkill.create({
      data: {
        userId: users[0].id,
        skillId: skills[3].id, // Guitar
        level: SkillLevel.BEGINNER,
      },
    }),
    // Bob wants to learn Python and Photography
    prisma.learningSkill.create({
      data: {
        userId: users[1].id,
        skillId: skills[1].id, // Python
        level: SkillLevel.BEGINNER,
      },
    }),
    prisma.learningSkill.create({
      data: {
        userId: users[1].id,
        skillId: skills[5].id, // Photography
        level: SkillLevel.BEGINNER,
      },
    }),
    // Carol wants to learn React
    prisma.learningSkill.create({
      data: {
        userId: users[2].id,
        skillId: skills[2].id, // React
        level: SkillLevel.BEGINNER,
      },
    }),
  ]);

  console.log('✅ Created learning skills');

  // Create availability slots
  const availabilitySlots = await Promise.all([
    // Alice available Monday and Wednesday evenings
    prisma.availabilitySlot.create({
      data: {
        userId: users[0].id,
        dayOfWeek: 1, // Monday
        startTime: '18:00',
        endTime: '21:00',
        timezone: 'UTC',
      },
    }),
    prisma.availabilitySlot.create({
      data: {
        userId: users[0].id,
        dayOfWeek: 3, // Wednesday
        startTime: '18:00',
        endTime: '21:00',
        timezone: 'UTC',
      },
    }),
    // Bob available Tuesday and Thursday evenings
    prisma.availabilitySlot.create({
      data: {
        userId: users[1].id,
        dayOfWeek: 2, // Tuesday
        startTime: '19:00',
        endTime: '22:00',
        timezone: 'UTC',
      },
    }),
    prisma.availabilitySlot.create({
      data: {
        userId: users[1].id,
        dayOfWeek: 4, // Thursday
        startTime: '19:00',
        endTime: '22:00',
        timezone: 'UTC',
      },
    }),
    // Carol available weekends
    prisma.availabilitySlot.create({
      data: {
        userId: users[2].id,
        dayOfWeek: 6, // Saturday
        startTime: '10:00',
        endTime: '16:00',
        timezone: 'UTC',
      },
    }),
    prisma.availabilitySlot.create({
      data: {
        userId: users[2].id,
        dayOfWeek: 0, // Sunday
        startTime: '10:00',
        endTime: '16:00',
        timezone: 'UTC',
      },
    }),
  ]);

  console.log('✅ Created availability slots');

  // Create some sample credit transactions
  const creditTransactions = await Promise.all([
    prisma.creditTransaction.create({
      data: {
        userId: users[0].id,
        type: 'TOPUP',
        amount: 50,
        balance: 150,
        description: 'Initial credit topup',
      },
    }),
    prisma.creditTransaction.create({
      data: {
        userId: users[1].id,
        type: 'TOPUP',
        amount: 100,
        balance: 200,
        description: 'Initial credit topup',
      },
    }),
  ]);

  console.log('✅ Created credit transactions');

  console.log('🎉 Database seeding completed successfully!');
  console.log('\n📊 Summary:');
  console.log(`- ${skills.length} skills created`);
  console.log(`- ${users.length} users created`);
  console.log(`- ${teachingSkills.length} teaching skills created`);
  console.log(`- ${learningSkills.length} learning skills created`);
  console.log(`- ${availabilitySlots.length} availability slots created`);
  console.log(`- ${creditTransactions.length} credit transactions created`);

  console.log('\n🔑 Test Accounts:');
  users.forEach(user => {
    console.log(`- ${user.name} (${user.email}) - Password: password123`);
  });
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
