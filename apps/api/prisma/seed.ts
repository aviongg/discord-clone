import bcrypt from 'bcryptjs';
import { prisma } from '../src/database/prisma';

async function main() {
  console.log('🌱 Starting idempotent database seed...');

  const demoPasswordHash = await bcrypt.hash('demo1234', 10);

  // 1. Seed Users
  const sneha = await prisma.user.upsert({
    where: { username: 'sneha' },
    update: {
      displayName: 'Sneha Ali',
      bio: 'Sole student developer & full-stack architect.',
    },
    create: {
      username: 'sneha',
      email: 'sneha@demo.local',
      displayName: 'Sneha Ali',
      passwordHash: demoPasswordHash,
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      status: 'online',
      customStatus: 'Building Discord Clone ✨',
      bannerColor: '#5865f2',
      bio: 'Sole student developer & full-stack architect.',
    },
  });

  // Check if legacy 'suleman' user exists; if so, update to 'jordan' to preserve relational foreign keys
  const legacyUser = await prisma.user.findUnique({ where: { username: 'suleman' } });
  let jordan;
  if (legacyUser) {
    jordan = await prisma.user.update({
      where: { id: legacyUser.id },
      data: {
        username: 'jordan',
        email: 'jordan@demo.local',
        displayName: 'Jordan Lee',
        passwordHash: demoPasswordHash,
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
        status: 'online',
        customStatus: 'Studying for exams 📚',
        bannerColor: '#23a559',
        bio: 'Computer Science student & peer study collaborator.',
      },
    });
  } else {
    jordan = await prisma.user.upsert({
      where: { username: 'jordan' },
      update: {},
      create: {
        username: 'jordan',
        email: 'jordan@demo.local',
        displayName: 'Jordan Lee',
        passwordHash: demoPasswordHash,
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
        status: 'online',
        customStatus: 'Studying for exams 📚',
        bannerColor: '#23a559',
        bio: 'Computer Science student & peer study collaborator.',
      },
    });
  }

  const alex = await prisma.user.upsert({
    where: { username: 'alex' },
    update: {},
    create: {
      username: 'alex',
      email: 'alex@demo.local',
      displayName: 'Alex Chen',
      passwordHash: demoPasswordHash,
      avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150',
      status: 'idle',
      customStatus: 'Reviewing pull requests ☕',
      bannerColor: '#f0b232',
      bio: 'QA Engineer and open-source enthusiast.',
    },
  });

  console.log(`✓ Seeded users: ${sneha.username}, ${jordan.username}, ${alex.username}`);

  // 2. Establish Friendships
  await prisma.friendship.upsert({
    where: { userId_friendId: { userId: sneha.id, friendId: jordan.id } },
    update: {},
    create: { userId: sneha.id, friendId: jordan.id, status: 'ACCEPTED' },
  });

  await prisma.friendship.upsert({
    where: { userId_friendId: { userId: sneha.id, friendId: alex.id } },
    update: {},
    create: { userId: sneha.id, friendId: alex.id, status: 'ACCEPTED' },
  });

  // 3. Seed Server: TUF Study Hub
  let nustServer = await prisma.server.findFirst({
    where: { name: 'TUF Study Hub' },
  });

  if (!nustServer) {
    // Check if legacy 'NUST Study Hub' exists and rename it
    const legacyServer = await prisma.server.findFirst({ where: { name: 'NUST Study Hub' } });
    if (legacyServer) {
      nustServer = await prisma.server.update({
        where: { id: legacyServer.id },
        data: { name: 'TUF Study Hub' },
      });
    } else {
      nustServer = await prisma.server.create({
        data: {
          name: 'TUF Study Hub',
          description: 'Collaborative academic study group for computer science & software engineering.',
          icon: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=150',
          ownerId: sneha.id,
          members: {
            create: [
              { userId: sneha.id, role: 'OWNER' },
              { userId: jordan.id, role: 'MEMBER' },
              { userId: alex.id, role: 'MEMBER' },
            ],
          },
          categories: {
            create: [
              { name: 'INFORMATION', position: 0 },
              { name: 'GENERAL', position: 1 },
              { name: 'ACADEMICS', position: 2 },
              { name: 'FOCUS ROOMS', position: 3 },
              { name: 'VOICE CHANNELS', position: 4 },
            ],
          },
        },
        include: { categories: true },
      });
    }
  } else {
    await prisma.server.update({
      where: { id: nustServer.id },
      data: { ownerId: sneha.id },
    });
  }

  // Ensure members for NUST Study Hub
  await prisma.serverMember.upsert({
    where: { serverId_userId: { serverId: nustServer.id, userId: sneha.id } },
    update: { role: 'OWNER' },
    create: { serverId: nustServer.id, userId: sneha.id, role: 'OWNER' },
  });
  await prisma.serverMember.upsert({
    where: { serverId_userId: { serverId: nustServer.id, userId: jordan.id } },
    update: {},
    create: { serverId: nustServer.id, userId: jordan.id, role: 'MEMBER' },
  });
  await prisma.serverMember.upsert({
    where: { serverId_userId: { serverId: nustServer.id, userId: alex.id } },
    update: {},
    create: { serverId: nustServer.id, userId: alex.id, role: 'MEMBER' },
  });

  const categories = await prisma.channelCategory.findMany({
    where: { serverId: nustServer.id },
  });

  const catMap = Object.fromEntries(categories.map(c => [c.name, c.id]));

  // Create Channels for NUST Study Hub
  const channelDefinitions = [
    { name: 'welcome', type: 'TEXT', topic: 'Welcome to TUF Study Hub! Please review our rules.', categoryId: catMap['INFORMATION'], position: 0 },
    { name: 'announcements', type: 'TEXT', topic: 'Important course announcements and deadlines.', categoryId: catMap['INFORMATION'], position: 1 },
    { name: 'rules', type: 'TEXT', topic: 'Community standards and code of conduct.', categoryId: catMap['INFORMATION'], position: 2 },
    { name: 'general', type: 'TEXT', topic: 'General discussion for campus updates & tech banter.', categoryId: catMap['GENERAL'], position: 0 },
    { name: 'introductions', type: 'TEXT', topic: 'Say hello and tell us what you are working on!', categoryId: catMap['GENERAL'], position: 1 },
    { name: 'resources', type: 'TEXT', topic: 'Curated links, cheat sheets, papers, and books.', categoryId: catMap['GENERAL'], position: 2 },
    { name: 'assignments', type: 'TEXT', topic: 'Homework questions and peer troubleshooting.', categoryId: catMap['ACADEMICS'], position: 0 },
    { name: 'exam-preparation', type: 'TEXT', topic: 'Past paper discussions and study cram notes.', categoryId: catMap['ACADEMICS'], position: 1 },
    { name: 'group-projects', type: 'TEXT', topic: 'Team coordination and project deliverables.', categoryId: catMap['ACADEMICS'], position: 2 },
    { name: 'General Voice', type: 'VOICE', topic: 'Open voice lounge for group chat.', categoryId: catMap['VOICE CHANNELS'], position: 0 },
    { name: 'Study Lounge', type: 'VOICE', topic: 'Quiet study background room.', categoryId: catMap['VOICE CHANNELS'], position: 1 },
  ];

  for (const ch of channelDefinitions) {
    const existing = await prisma.channel.findFirst({
      where: { serverId: nustServer.id, name: ch.name },
    });
    if (!existing) {
      await prisma.channel.create({
        data: {
          serverId: nustServer.id,
          name: ch.name,
          type: ch.type,
          topic: ch.topic,
          categoryId: ch.categoryId,
          position: ch.position,
        },
      });
    }
  }

  // 4. Seed Second Server: Developer Community
  let devServer = await prisma.server.findFirst({
    where: { name: 'Developer Community' },
  });

  if (!devServer) {
    devServer = await prisma.server.create({
      data: {
        name: 'Developer Community',
        description: 'Full-stack engineering, open source discussions, and architecture reviews.',
        icon: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=150',
        ownerId: sneha.id,
        members: {
          create: [
            { userId: sneha.id, role: 'OWNER' },
            { userId: jordan.id, role: 'ADMIN' },
            { userId: alex.id, role: 'MEMBER' },
          ],
        },
        categories: {
          create: [
            { name: 'WELCOME', position: 0 },
            { name: 'CODE TALK', position: 1 },
            { name: 'PRODUCTIVITY', position: 2 },
          ],
        },
      },
      include: { categories: true },
    });

    const devCats = await prisma.channelCategory.findMany({ where: { serverId: devServer.id } });
    const devCatMap = Object.fromEntries(devCats.map(c => [c.name, c.id]));

    await prisma.channel.createMany({
      data: [
        { serverId: devServer.id, categoryId: devCatMap['WELCOME'], name: 'rules', type: 'TEXT', position: 0 },
        { serverId: devServer.id, categoryId: devCatMap['CODE TALK'], name: 'typescript', type: 'TEXT', position: 0 },
        { serverId: devServer.id, categoryId: devCatMap['CODE TALK'], name: 'react', type: 'TEXT', position: 1 },
        { serverId: devServer.id, categoryId: devCatMap['CODE TALK'], name: 'node-backend', type: 'TEXT', position: 2 },
      ],
    });
  }

  // 5. Seed Messages in #general of NUST Study Hub
  const generalChannel = await prisma.channel.findFirst({
    where: { serverId: nustServer.id, name: 'general' },
  });

  if (generalChannel) {
    const existingMessages = await prisma.message.count({
      where: { channelId: generalChannel.id },
    });

    if (existingMessages === 0) {
      const msg1 = await prisma.message.create({
        data: {
          channelId: generalChannel.id,
          senderId: sneha.id,
          content: 'Hey everyone! Welcome to TUF Study Hub. The full-stack Discord clone architecture sprint is live!',
          createdAt: new Date(Date.now() - 3600000 * 4),
        },
      });

      const msg2 = await prisma.message.create({
        data: {
          channelId: generalChannel.id,
          senderId: jordan.id,
          content: 'Awesome! The Discord UI shell is coming together nicely with React 19 and Tailwind v4. The server rail, channel sidebar, and chat layout look crisp.',
          replyToId: msg1.id,
          createdAt: new Date(Date.now() - 3600000 * 3),
        },
      });

      const msg3 = await prisma.message.create({
        data: {
          channelId: generalChannel.id,
          senderId: alex.id,
          content: 'Great progress. I verified the PostgreSQL 17 models and Prisma 7 adapter configuration. All foreign keys and unique constraints are passing.',
          createdAt: new Date(Date.now() - 3600000 * 2),
        },
      });

      await prisma.message.create({
        data: {
          channelId: generalChannel.id,
          senderId: jordan.id,
          content: 'Remember that Collaborative Focus Rooms use server-authoritative Pomodoro timers so all connected clients stay synchronized to the second.',
          createdAt: new Date(Date.now() - 3600000),
        },
      });

      // Add reaction
      await prisma.messageReaction.create({
        data: { messageId: msg2.id, userId: jordan.id, emoji: '🔥' },
      });
      await prisma.messageReaction.create({
        data: { messageId: msg2.id, userId: alex.id, emoji: '🚀' },
      });
    }
  }

  // 6. Seed Focus Rooms
  const existingFocusRoom = await prisma.focusRoom.findFirst({
    where: { serverId: nustServer.id, name: 'Exam Focus' },
  });

  if (!existingFocusRoom) {
    await prisma.focusRoom.create({
      data: {
        serverId: nustServer.id,
        name: 'Exam Focus',
        description: 'Intense 25-minute Pomodoro study session for final exams.',
        hostId: sneha.id,
        phase: 'FOCUS',
        durationSeconds: 1500,
        remainingSeconds: 1200,
        isPaused: false,
        startedAt: new Date(),
        endsAt: new Date(Date.now() + 1200 * 1000),
        completedSessionsCount: 2,
        participants: {
          create: [{ userId: sneha.id }, { userId: jordan.id }],
        },
      },
    });

    await prisma.focusRoom.create({
      data: {
        serverId: nustServer.id,
        name: 'Deep Work',
        description: 'Silent coding and architecture review session.',
        hostId: sneha.id,
        phase: 'IDLE',
        durationSeconds: 1500,
        remainingSeconds: 1500,
        isPaused: false,
        completedSessionsCount: 0,
        participants: {
          create: [{ userId: sneha.id }],
        },
      },
    });
  }

  // 7. Seed Anonymous Poll in #general
  if (generalChannel) {
    const existingPoll = await prisma.poll.findFirst({
      where: { channelId: generalChannel.id },
    });

    if (!existingPoll) {
      const pollMessage = await prisma.message.create({
        data: {
          channelId: generalChannel.id,
          senderId: sneha.id,
          content: '📊 Poll: Which productivity feature should we demonstrate first for the university evaluation?',
          createdAt: new Date(Date.now() - 1800000),
        },
      });

      const poll = await prisma.poll.create({
        data: {
          channelId: generalChannel.id,
          messageId: pollMessage.id,
          creatorId: sneha.id,
          question: 'Which productivity feature should we demonstrate first for the university evaluation?',
          expiresAt: new Date(Date.now() + 86400000 * 3),
          options: {
            create: [
              { text: 'Collaborative Focus Rooms (Pomodoro)' },
              { text: 'AI Chat Assistant Summary' },
              { text: 'Instant Message Translation' },
              { text: 'Anonymous Polls & Suggestions' },
            ],
          },
        },
        include: { options: true },
      });

      // Seed anonymous votes
      const crypto = await import('crypto');
      const secret = 'discord-clone-dev-secret-key-12345';
      const hash1 = crypto.createHmac('sha256', secret).update(`${poll.id}:${jordan.id}`).digest('hex');
      const hash2 = crypto.createHmac('sha256', secret).update(`${poll.id}:${alex.id}`).digest('hex');

      await prisma.pollVote.create({
        data: { pollId: poll.id, optionId: poll.options[0].id, voterHash: hash1 },
      });
      await prisma.pollVote.create({
        data: { pollId: poll.id, optionId: poll.options[1].id, voterHash: hash2 },
      });
    }
  }

  // 8. Seed Anonymous Suggestions
  const existingSuggestion = await prisma.suggestion.findFirst({
    where: { serverId: nustServer.id },
  });

  if (!existingSuggestion) {
    await prisma.suggestion.create({
      data: {
        serverId: nustServer.id,
        authorHash: 'anon_crypto_hash_seed_1',
        title: 'Add dark/light theme switchable presets',
        description: 'Provide an option for users who prefer higher contrast or alternate dark mode shades (e.g. AMOLED Midnight).',
        status: 'UNDER_REVIEW',
      },
    });

    await prisma.suggestion.create({
      data: {
        serverId: nustServer.id,
        authorHash: 'anon_crypto_hash_seed_2',
        title: 'Integrate markdown math rendering (KaTeX) in study channels',
        description: 'Students in mathematics and engineering courses would greatly benefit from LaTeX formula support in chat messages.',
        status: 'APPROVED',
      },
    });
  }

  // 9. Seed Direct Message Conversation between Sneha and Jordan
  const existingDM = await prisma.directConversation.findFirst({
    where: {
      AND: [
        { participants: { some: { userId: sneha.id } } },
        { participants: { some: { userId: jordan.id } } },
      ],
    },
  });

  if (!existingDM) {
    const dm = await prisma.directConversation.create({
      data: {
        isGroup: false,
        participants: {
          create: [{ userId: sneha.id }, { userId: jordan.id }],
        },
      },
    });

    await prisma.message.create({
      data: {
        directConversationId: dm.id,
        senderId: sneha.id,
        content: 'Hey Jordan, ready for our focus study sprint?',
      },
    });

    await prisma.message.create({
      data: {
        directConversationId: dm.id,
        senderId: jordan.id,
        content: 'Looking great Sneha! Sessions, REST endpoints, and Socket.IO real-time channels are running smoothly.',
      },
    });
  }

  console.log('✅ Database seed completed successfully!');
  console.log('📋 Local Development Demo Credentials:');
  console.log('   User 1: sneha / demo1234  (email: sneha@demo.local)');
  console.log('   User 2: jordan / demo1234 (email: jordan@demo.local)');
  console.log('   User 3: alex / demo1234    (email: alex@demo.local)');
}

main()
  .catch(e => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
