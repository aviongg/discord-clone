import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';

/**
 * Deterministic UUID generator to ensure 100% idempotent database seeding.
 */
function deterministicUuid(seedKey: string): string {
  const hash = crypto.createHash('sha256').update('discord-clone-rich-' + seedKey).digest('hex');
  return [
    hash.substring(0, 8),
    hash.substring(8, 12),
    '4' + hash.substring(13, 16),
    ((parseInt(hash.substring(16, 18), 16) & 0x3f) | 0x80).toString(16) + hash.substring(18, 20),
    hash.substring(20, 32),
  ].join('-');
}

interface SeedMessageDef {
  key: string;
  sender: string;
  content: string;
  daysAgo: number;
  hoursAgo: number;
  minutesAgo: number;
  replyToKey?: string;
  reactions?: Array<{ user: string; emoji: string }>;
}

interface UserProfileDef {
  legacyUsernames: string[];
  username: string;
  displayName: string;
  bio: string;
  avatar: string;
  status: string;
  customStatus: string;
  bannerColor: string;
}

async function upsertPreservingUser(def: UserProfileDef, passwordHash: string) {
  const existingTarget = await prisma.user.findUnique({ where: { username: def.username } });
  if (existingTarget) {
    return prisma.user.update({
      where: { id: existingTarget.id },
      data: {
        email: `${def.username}@demo.local`,
        displayName: def.displayName,
        avatar: def.avatar,
        status: def.status,
        customStatus: def.customStatus,
        bannerColor: def.bannerColor,
        bio: def.bio,
      },
    });
  }

  for (const legacy of def.legacyUsernames) {
    const legacyUser = await prisma.user.findUnique({ where: { username: legacy } });
    if (legacyUser) {
      return prisma.user.update({
        where: { id: legacyUser.id },
        data: {
          username: def.username,
          email: `${def.username}@demo.local`,
          displayName: def.displayName,
          avatar: def.avatar,
          status: def.status,
          customStatus: def.customStatus,
          bannerColor: def.bannerColor,
          bio: def.bio,
        },
      });
    }
  }

  return prisma.user.create({
    data: {
      username: def.username,
      email: `${def.username}@demo.local`,
      displayName: def.displayName,
      passwordHash,
      avatar: def.avatar,
      status: def.status,
      customStatus: def.customStatus,
      bannerColor: def.bannerColor,
      bio: def.bio,
    },
  });
}

export async function seedRichDemonstrationData() {
  console.log('🌱 Starting Pakistani Student Community & DM Seeding...');
  const startTime = Date.now();

  const demoPasswordHash = await bcrypt.hash('demo1234', 10);

  // 1. Keep Sneha Ali unchanged as sole student developer
  const sneha = await prisma.user.upsert({
    where: { username: 'sneha' },
    update: {
      displayName: 'Sneha Ali',
      bio: 'Sole student developer & full-stack architect.',
      customStatus: 'Building Discord Clone ✨',
      bannerColor: '#5865f2',
      status: 'online',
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

  // 2. Realistic Pakistani University Student Personas (preserving legacy UUIDs)
  const studentDefs: UserProfileDef[] = [
    {
      legacyUsernames: ['jordan', 'suleman'],
      username: 'hamza',
      displayName: 'Hamza Ahmed',
      bio: 'Final-year CS student, backend & DBMS nerd. Chai runs in my veins.',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
      status: 'online',
      customStatus: 'FYP submission week',
      bannerColor: '#23a559',
    },
    {
      legacyUsernames: ['alex'],
      username: 'fatima',
      displayName: 'Fatima Zahra',
      bio: 'SE senior, React & TypeScript enthusiast. Always refactoring at 2 AM.',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
      status: 'online',
      customStatus: 'Coffee and debugging',
      bannerColor: '#eb459e',
    },
    {
      legacyUsernames: [],
      username: 'bilal',
      displayName: 'Bilal Hassan',
      bio: 'CS undergrad, competitive gaming & late-night Discord voice sessions.',
      avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150',
      status: 'online',
      customStatus: 'Valorant after 10',
      bannerColor: '#9b59b6',
    },
    {
      legacyUsernames: [],
      username: 'ayesha',
      displayName: 'Ayesha Khan',
      bio: 'SE senior, study group organizer & UI perfectionist.',
      avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150',
      status: 'online',
      customStatus: 'Need lecture notes',
      bannerColor: '#f0b232',
    },
    {
      legacyUsernames: ['maya'],
      username: 'hira',
      displayName: 'Hira Malik',
      bio: 'Algorithms TA & competitive programmer. Trying to survive graph theory.',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      status: 'idle',
      customStatus: 'Busy with finals',
      bannerColor: '#e91e63',
    },
    {
      legacyUsernames: ['tariq'],
      username: 'abdullah',
      displayName: 'Abdullah Raza',
      bio: 'Systems & Cloud student, Docker tinkerer & biryani connoisseur.',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      status: 'online',
      customStatus: 'CS assignment pending',
      bannerColor: '#5865f2',
    },
    {
      legacyUsernames: ['elena'],
      username: 'mahnoor',
      displayName: 'Mahnoor Sheikh',
      bio: 'Data Science & AI enthusiast, Python notebooks & midnight chai breaks.',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
      status: 'dnd',
      customStatus: 'In class rn',
      bannerColor: '#ed4245',
    },
    {
      legacyUsernames: ['dev_sharma'],
      username: 'zain',
      displayName: 'Zain Ali',
      bio: 'Full-stack builder, internship hunter & weekend tape-ball captain.',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      status: 'offline',
      customStatus: 'Fixing merge conflicts',
      bannerColor: '#57f287',
    },
    {
      legacyUsernames: ['lucas'],
      username: 'ali',
      displayName: 'Ali Raza',
      bio: 'Web standards, REST APIs & testing nerd. Sleeps during 8 AM lectures.',
      avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150',
      status: 'idle',
      customStatus: 'Debugging Express routes',
      bannerColor: '#3498db',
    },
    {
      legacyUsernames: ['sarah'],
      username: 'laiba',
      displayName: 'Laiba Noor',
      bio: 'Product-minded SE student, notes curator & campus photography hobbyist.',
      avatar: 'https://images.unsplash.com/photo-1548142813-c348350df52b?w=150',
      status: 'offline',
      customStatus: 'Making slides for demo',
      bannerColor: '#e67e22',
    },
    {
      legacyUsernames: [],
      username: 'zainab',
      displayName: 'Zainab Tariq',
      bio: 'Database systems & backend engineering student.',
      avatar: 'https://images.unsplash.com/photo-1544723795-3fb6469f5b39?w=150',
      status: 'online',
      customStatus: 'PostgreSQL query tuning',
      bannerColor: '#1abc9c',
    },
    {
      legacyUsernames: [],
      username: 'omar',
      displayName: 'Omar Farooq',
      bio: 'Junior CS student learning TypeScript & React fast.',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
      status: 'online',
      customStatus: 'Lab 4 almost done',
      bannerColor: '#f39c12',
    },
  ];

  const userMap: Record<string, string> = {
    sneha: sneha.id,
  };

  for (const def of studentDefs) {
    const user = await upsertPreservingUser(def, demoPasswordHash);
    userMap[def.username] = user.id;
  }

  console.log(`✓ Synchronized ${Object.keys(userMap).length} Pakistani student profiles.`);

  // Establish friendships between Sneha and her Pakistani peers
  const friendUsernames = ['hamza', 'fatima', 'bilal', 'ayesha', 'hira', 'abdullah', 'mahnoor', 'zain', 'ali', 'laiba'];
  for (const fname of friendUsernames) {
    const fid = userMap[fname];
    if (!fid) continue;
    const existing = await prisma.friendship.findFirst({
      where: {
        OR: [
          { userId: sneha.id, friendId: fid },
          { userId: fid, friendId: sneha.id },
        ],
      },
    });
    if (!existing) {
      await prisma.friendship.create({
        data: { userId: sneha.id, friendId: fid, status: 'ACCEPTED' },
      });
    }
  }

  // 3. Ensure Servers & Server Membership
  const tufServer = await prisma.server.findFirst({
    where: { OR: [{ name: 'TUF Study Hub' }, { name: 'NUST Study Hub' }] },
  });
  const devServer = await prisma.server.findFirst({ where: { name: 'Developer Community' } });

  if (!tufServer || !devServer) {
    throw new Error('Core servers not found. Please run npm run db:seed first.');
  }

  for (const [uname, uid] of Object.entries(userMap)) {
    await prisma.serverMember.upsert({
      where: { serverId_userId: { serverId: tufServer.id, userId: uid } },
      update: {},
      create: {
        serverId: tufServer.id,
        userId: uid,
        role: uname === 'sneha' ? 'OWNER' : uname === 'hamza' || uname === 'hira' ? 'MODERATOR' : 'MEMBER',
      },
    });
    await prisma.serverMember.upsert({
      where: { serverId_userId: { serverId: devServer.id, userId: uid } },
      update: {},
      create: {
        serverId: devServer.id,
        userId: uid,
        role: uname === 'sneha' ? 'OWNER' : uname === 'zain' ? 'ADMIN' : 'MEMBER',
      },
    });
  }

  const tufChannels = await prisma.channel.findMany({ where: { serverId: tufServer.id } });
  const devChannels = await prisma.channel.findMany({ where: { serverId: devServer.id } });

  const tufChannelMap = Object.fromEntries(tufChannels.map(c => [c.name, c.id]));
  const devChannelMap = Object.fromEntries(devChannels.map(c => [c.name, c.id]));

  // Clean up explicitly identified obsolete legacy DM & robotic numbered channel filler records
  // while preserving all authentic existing discussions and Pakistani DMs.
  const obsoleteMessageIdsToClean = [
    ...Array.from({ length: 45 }, (_, i) => deterministicUuid(`dmsj-${i + 1}`)),
    ...Array.from({ length: 40 }, (_, i) => deterministicUuid(`dmsa-${i + 1}`)),
    ...Array.from({ length: 35 }, (_, i) => deterministicUuid(`dmsay-${i + 1}`)),
    ...Array.from({ length: 30 }, (_, i) => deterministicUuid(`dmja-${i + 1}`)),
    // Obsolete robotic numbered channel templates from early bulk seed:
    ...Array.from({ length: 20 }, (_, i) => deterministicUuid(`res-${26 + i}`)),
    ...Array.from({ length: 50 }, (_, i) => deterministicUuid(`asg-${16 + i}`)),
    ...Array.from({ length: 67 }, (_, i) => deterministicUuid(`int-${14 + i}`)),
    ...Array.from({ length: 61 }, (_, i) => deterministicUuid(`exm-${5 + i}`)),
    ...Array.from({ length: 70 }, (_, i) => deterministicUuid(`prj-${6 + i}`)),
  ];
  await prisma.message.deleteMany({
    where: { id: { in: obsoleteMessageIdsToClean } },
  });

  // Remove the 7 leftover non-TUF legacy persona lines in #general (excluding Zainab Tariq's surname)
  await prisma.message.deleteMany({
    where: {
      id: {
        in: [
          '4c29f2d6-849e-49f2-8aa9-7690f9f298f3',
          '962c1e47-a6c5-49e1-b5d6-4f6c4af5d162',
          '1e294743-404c-4e4b-b022-12a789534b0e',
          '626ec30c-617e-41b7-bdc7-0d30ed53e51d',
          '6011629f-2906-49ef-85a2-237aa5eed1da',
          '88dd6cfc-4982-4d22-987b-864d9066d1b8',
          'a77ec818-b1cf-4e6f-80ba-f3f063b80072',
        ],
      },
    },
  });

  // Clean up any empty 0-message orphan DM left behind from retired Jordan/Alex fixture
  const allDms = await prisma.directConversation.findMany({
    where: { isGroup: false },
    include: { _count: { select: { messages: true } } },
  });
  const emptyDmIds = allDms.filter(d => d._count.messages === 0).map(d => d.id);
  if (emptyDmIds.length > 0) {
    await prisma.directConversation.deleteMany({ where: { id: { in: emptyDmIds } } });
  }

  // Helper to get or create 1-on-1 DM
  async function getOrCreateDm(u1Name: string, u2Name: string) {
    const id1 = userMap[u1Name];
    const id2 = userMap[u2Name];
    let dm = await prisma.directConversation.findFirst({
      where: {
        isGroup: false,
        AND: [
          { participants: { some: { userId: id1 } } },
          { participants: { some: { userId: id2 } } },
        ],
      },
    });
    if (!dm) {
      dm = await prisma.directConversation.create({
        data: {
          isGroup: false,
          participants: {
            create: [{ userId: id1 }, { userId: id2 }],
          },
        },
      });
    }
    return dm.id;
  }

  // Helper to get or create Group DM
  async function getOrCreateGroupDm(name: string, participantNames: string[]) {
    let dm = await prisma.directConversation.findFirst({
      where: { isGroup: true, name },
    });
    if (!dm) {
      dm = await prisma.directConversation.create({
        data: {
          isGroup: true,
          name,
          participants: {
            create: participantNames.map(n => ({ userId: userMap[n] })),
          },
        },
      });
    }
    return dm.id;
  }

  // Base reference time: current seed anchor
  const baseTime = new Date('2026-12-03T18:00:00Z').getTime();

  function calcDate(daysAgo: number, hoursAgo: number, minutesAgo: number): Date {
    const msAgo = (daysAgo * 86400 + hoursAgo * 3600 + minutesAgo * 60) * 1000;
    return new Date(baseTime - msAgo);
  }

  let totalSeeded = 0;
  const channelStats: Record<string, number> = {};

  async function seedChannelBatch(
    targetName: string,
    isDm: boolean,
    targetId: string,
    messages: SeedMessageDef[]
  ) {
    let count = 0;
    let latestDate: Date | null = null;
    const messageIdMap: Record<string, string> = {};

    for (const msg of messages) {
      const msgId = deterministicUuid(msg.key);
      messageIdMap[msg.key] = msgId;

      const senderId = userMap[msg.sender];
      if (!senderId) continue;

      const createdAt = calcDate(msg.daysAgo, msg.hoursAgo, msg.minutesAgo);
      if (!latestDate || createdAt > latestDate) latestDate = createdAt;
      const replyToId = msg.replyToKey ? messageIdMap[msg.replyToKey] : undefined;

      await prisma.message.upsert({
        where: { id: msgId },
        update: {
          content: msg.content,
          createdAt,
          directConversationId: isDm ? targetId : null,
          channelId: isDm ? null : targetId,
          replyToId: replyToId || null,
        },
        create: {
          id: msgId,
          content: msg.content,
          senderId,
          channelId: isDm ? null : targetId,
          directConversationId: isDm ? targetId : null,
          replyToId: replyToId || null,
          createdAt,
        },
      });

      count++;

      if (msg.reactions && msg.reactions.length > 0) {
        for (const r of msg.reactions) {
          const rUserId = userMap[r.user];
          if (!rUserId) continue;
          await prisma.messageReaction.upsert({
            where: {
              messageId_userId_emoji: {
                messageId: msgId,
                userId: rUserId,
                emoji: r.emoji,
              },
            },
            update: {},
            create: {
              messageId: msgId,
              userId: rUserId,
              emoji: r.emoji,
            },
          });
        }
      }
    }

    if (isDm && latestDate) {
      await prisma.directConversation.update({
        where: { id: targetId },
        data: { updatedAt: latestDate },
      });
    }

    channelStats[targetName] = (channelStats[targetName] || 0) + count;
    totalSeeded += count;
    return latestDate;
  }

  // ----------------------------------------------------
  // A. TUF STUDY HUB: #announcements (20 messages)
  // ----------------------------------------------------
  const announcements: SeedMessageDef[] = [
    { key: 'ann-1', sender: 'sneha', content: '📢 Welcome to the Fall 2026 TUF Study Hub workspace! Channels are organized for coursework, labs, Focus Rooms, and voice hangouts.', daysAgo: 28, hoursAgo: 4, minutesAgo: 0, reactions: [{ user: 'hamza', emoji: '🎉' }, { user: 'hira', emoji: '❤️' }] },
    { key: 'ann-2', sender: 'hira', content: 'Reminder: DSA Lab 1 submissions close this Friday at 11:59 PM. Make sure your repos are pushed cleanly.', daysAgo: 25, hoursAgo: 2, minutesAgo: 10 },
    { key: 'ann-3', sender: 'sneha', content: 'Database Project Milestone 1 guidelines uploaded to #resources. PostgreSQL schemas need proper foreign keys and cascade rules.', daysAgo: 22, hoursAgo: 6, minutesAgo: 30, reactions: [{ user: 'zainab', emoji: '👍' }] },
    { key: 'ann-4', sender: 'fatima', content: 'Automated Vitest suite is live. Run `npm run test:api` locally before opening PRs.', daysAgo: 20, hoursAgo: 1, minutesAgo: 15 },
    { key: 'ann-5', sender: 'hira', content: 'Midterm exam date confirmed for Algorithms: Thursday November 19 in CS Block Hall B.', daysAgo: 17, hoursAgo: 5, minutesAgo: 0, reactions: [{ user: 'bilal', emoji: '👀' }] },
    { key: 'ann-6', sender: 'sneha', content: 'Pomodoro Focus Rooms are up! Join Exam Focus or Deep Work from the sidebar to sync study timers with classmates.', daysAgo: 15, hoursAgo: 3, minutesAgo: 40, reactions: [{ user: 'ayesha', emoji: '🔥' }, { user: 'hamza', emoji: '🚀' }] },
    { key: 'ann-7', sender: 'zain', content: 'Campus Wi-Fi maintenance tonight 2:00 AM to 4:00 AM. Push your code before midnight if you are on hostel net.', daysAgo: 12, hoursAgo: 8, minutesAgo: 0 },
    { key: 'ann-8', sender: 'hira', content: 'Office hours moved to 4 PM today in Study Lounge voice channel.', daysAgo: 10, hoursAgo: 2, minutesAgo: 20 },
    { key: 'ann-9', sender: 'sneha', content: 'Anonymous polls are enabled in study channels so everyone can vote on class timings freely.', daysAgo: 8, hoursAgo: 4, minutesAgo: 0, reactions: [{ user: 'ali', emoji: '💯' }] },
    { key: 'ann-10', sender: 'fatima', content: 'QA checklist for final project evaluation is posted. Covering auth, real-time sockets, translation, and WebRTC voice.', daysAgo: 6, hoursAgo: 7, minutesAgo: 10 },
    { key: 'ann-11', sender: 'laiba', content: 'Uploaded cleaned lecture slides for Distributed Systems in #resources.', daysAgo: 5, hoursAgo: 3, minutesAgo: 45 },
    { key: 'ann-12', sender: 'sneha', content: 'Voice channels now show live participant stage & WebRTC connection state. Hop into General Voice anytime!', daysAgo: 4, hoursAgo: 1, minutesAgo: 30, reactions: [{ user: 'fatima', emoji: '🎧' }] },
    { key: 'ann-13', sender: 'hira', content: 'Assignment 4 is out. Focus on relational indexing, B-trees, and transaction isolation.', daysAgo: 3, hoursAgo: 5, minutesAgo: 0 },
    { key: 'ann-14', sender: 'zain', content: 'Quick reminder: PostgreSQL runs on port 5434 in our project setup so it never clashes with default 5432.', daysAgo: 2, hoursAgo: 9, minutesAgo: 15 },
    { key: 'ann-15', sender: 'sneha', content: 'Final evaluation deadline is December 10, 2026. Let us wrap up final QA and polish cleanly!', daysAgo: 1, hoursAgo: 4, minutesAgo: 0, reactions: [{ user: 'hamza', emoji: '🔥' }, { user: 'hira', emoji: '👏' }, { user: 'ayesha', emoji: '❤️' }] },
    { key: 'ann-16', sender: 'fatima', content: 'About & Credits tab updated cleanly — Sneha Ali is credited as the sole student developer.', daysAgo: 1, hoursAgo: 1, minutesAgo: 30 },
    { key: 'ann-17', sender: 'zainab', content: 'Best of luck everyone finishing finals prep and FYP demos this week!', daysAgo: 0, hoursAgo: 18, minutesAgo: 0, reactions: [{ user: 'sneha', emoji: '🙏' }] },
    { key: 'ann-18', sender: 'ayesha', content: 'Focus Room cram session at 3 PM today — join if you need accountability!', daysAgo: 0, hoursAgo: 12, minutesAgo: 0 },
    { key: 'ann-19', sender: 'abdullah', content: 'Message grouping and RTL Urdu translation card look super clean now.', daysAgo: 0, hoursAgo: 5, minutesAgo: 30 },
    { key: 'ann-20', sender: 'sneha', content: 'All features tested end-to-end across local dev and XAMPP Apache deployment!', daysAgo: 0, hoursAgo: 2, minutesAgo: 15, reactions: [{ user: 'hamza', emoji: '🚀' }, { user: 'fatima', emoji: '💯' }] },
  ];
  if (tufChannelMap['announcements']) {
    await seedChannelBatch('announcements', false, tufChannelMap['announcements'], announcements);
  }

  // ----------------------------------------------------
  // B. TUF STUDY HUB: #general (90 messages, natural Pakistani campus vibe)
  // ----------------------------------------------------
  const generalDialogues = [
    { s: 'sneha', c: 'Salam everyone! Welcome to TUF Study Hub server!', d: 27, h: 8, m: 0, r: [{ u: 'hamza', e: '👋' }] },
    { s: 'hamza', c: 'Walaikum Assalam Sneha! Server looking super clean ngl', d: 27, h: 8, m: 2 },
    { s: 'bilal', c: 'yooo lets gooo semester 7 grind starts today', d: 27, h: 8, m: 5 },
    { s: 'ayesha', c: 'Salam all! Hope everyone survived the 8:30 AM lecture lol', d: 27, h: 8, m: 7 },
    { s: 'abdullah', c: 'barely survived, half asleep on the back bench', d: 27, h: 8, m: 9 },
    { s: 'hira', c: 'Welcome juniors & seniors! Check #rules and grab your channels.', d: 27, h: 8, m: 12 },
    { s: 'fatima', c: 'Hey guys, excited to finally have one place for notes and code help', d: 27, h: 8, m: 15 },
    { s: 'zain', c: 'did anyone setup local postgres 18 yet?', d: 27, h: 8, m: 20 },
    { s: 'sneha', c: 'yes running on port 5434 so it stays separate from pgAdmin default 5432', d: 27, h: 8, m: 22 },
    { s: 'zain', c: 'smart move honestly saves so much port conflict headache', d: 27, h: 8, m: 24, r: [{ u: 'sneha', e: '👍' }] },

    { s: 'bilal', c: 'anyone at the main library right now?', d: 24, h: 14, m: 0 },
    { s: 'hamza', c: 'im on 2nd floor, quiet corner near sockets', d: 24, h: 14, m: 3 },
    { s: 'bilal', c: 'ek seat rakhna, coming in 10 mins', d: 24, h: 14, m: 4 },
    { s: 'hamza', c: 'done table 4', d: 24, h: 14, m: 5 },
    { s: 'ayesha', c: 'bilal agar cafe ke paas se guzro toh iced coffee le aana please ☕', d: 24, h: 14, m: 7 },
    { s: 'bilal', c: 'got you, extra caramel?', d: 24, h: 14, m: 9 },
    { s: 'ayesha', c: 'yesss thank you!!', d: 24, h: 14, m: 10 },
    { s: 'abdullah', c: 'cafe pe aaj bohot rush hai bhai, break mein line 20 log lambi thi', d: 24, h: 14, m: 15 },
    { s: 'laiba', c: 'ground floor chai stall pe garam chai better hai tbh', d: 24, h: 14, m: 18 },
    { s: 'bilal', c: 'chai stall always wins lol', d: 24, h: 14, m: 20 },

    { s: 'zainab', c: 'quick question: raw SQL queries for lab or Prisma ORM?', d: 21, h: 11, m: 0 },
    { s: 'mahnoor', c: 'EXPLAIN ANALYZE ke liye raw SQL, backend APIs ke liye Prisma', d: 21, h: 11, m: 2 },
    { s: 'ali', c: 'Prisma with TypeScript types catches so many bugs before runtime', d: 21, h: 11, m: 5 },
    { s: 'sneha', c: 'yup we used Prisma + PostgreSQL across all workspaces', d: 21, h: 11, m: 7, r: [{ u: 'zainab', e: '🔥' }] },
    { s: 'hamza', c: 'migrations are super smooth once schema relations are clean', d: 21, h: 11, m: 10 },
    { s: 'omar', c: 'cascade delete kaise lagate hain when server gets deleted?', d: 21, h: 11, m: 12 },
    { s: 'sneha', c: 'onDelete: Cascade on the relation field in schema.prisma!', d: 21, h: 11, m: 15 },
    { s: 'omar', c: 'ohhh sahi shukriya!', d: 21, h: 11, m: 17 },

    { s: 'ayesha', c: 'yar assignment 2 kitni lambi hai 😭', d: 18, h: 16, m: 0 },
    { s: 'bilal', c: 'sach mein, 5 questions aur har ek ke 3 subparts', d: 18, h: 16, m: 2 },
    { s: 'hamza', c: 'Q4 wala recursive tree traversal sab ko tang kar raha hai', d: 18, h: 16, m: 4 },
    { s: 'ayesha', c: 'haan Q4 pe hi atki hoon subah se', d: 18, h: 16, m: 6 },
    { s: 'hira', c: 'hint for Q4: pehle paper pe recursion call stack draw karo, base case clear ho jayega', d: 18, h: 16, m: 8 },
    { s: 'ayesha', c: 'shukriya Hira! dry run karne se samajh aa gaya', d: 18, h: 16, m: 15 },
    { s: 'abdullah', c: 'dry run Zindabad haha', d: 18, h: 16, m: 18 },

    { s: 'fatima', c: 'tested Socket.IO rooms across multiple tabs today', d: 15, h: 19, m: 0 },
    { s: 'sneha', c: 'kaisa tha latency?', d: 15, h: 19, m: 2 },
    { s: 'fatima', c: 'instant delivery under 15ms! Typing indicators aur live messages dono smooth', d: 15, h: 19, m: 4, r: [{ u: 'sneha', e: '🚀' }] },
    { s: 'zain', c: 'did you check if Apache WS proxy handles reconnects cleanly?', d: 15, h: 19, m: 7 },
    { s: 'fatima', c: 'yes RewriteCond %{HTTP:Upgrade} =websocket routes seamlessly', d: 15, h: 19, m: 9 },

    { s: 'hamza', c: 'Saturday ko kaun kaun free hai group study ke liye?', d: 12, h: 10, m: 0 },
    { s: 'sneha', c: '2 baje ke baad free hoon', d: 12, h: 10, m: 3 },
    { s: 'fatima', c: 'count me in, General Voice pe call kar lete hain', d: 12, h: 10, m: 5 },
    { s: 'hira', c: 'I can join 3 to 5 PM for algo past papers', d: 12, h: 10, m: 8 },
    { s: 'bilal', c: 'main tab hi aoon ga agar samose hon ge lol', d: 12, h: 10, m: 12 },
    { s: 'laiba', c: 'brownies le kar aaoon gi main campus wale meetup pe!', d: 12, h: 10, m: 15, r: [{ u: 'bilal', e: '🍪' }, { u: 'ayesha', e: '❤️' }] },
    { s: 'ayesha', c: 'omg yay Laiba!!', d: 12, h: 10, m: 17 },

    { s: 'fatima', c: 'anyone up for a quick mic check in General Voice?', d: 9, h: 15, m: 0 },
    { s: 'hamza', c: 'joining in 30 sec', d: 9, h: 15, m: 1 },
    { s: 'sneha', c: 'main bhi aa rahi hoon, checking WebRTC peer mesh', d: 9, h: 15, m: 3 },
    { s: 'fatima', c: 'Hamza awaz bilkul crystal clear aa rahi hai', d: 9, h: 15, m: 5 },
    { s: 'hamza', c: 'same! zero lag', d: 9, h: 15, m: 7 },
    { s: 'bilal', c: 'sunai de raha hoon?? mic mute button dabaya hua tha 😂', d: 9, h: 15, m: 12 },
    { s: 'fatima', c: 'haha yes bilal ab aa rahi hai', d: 9, h: 15, m: 14 },

    { s: 'omar', c: 'translation button Urdu pe try kiya kisi ne?', d: 6, h: 14, m: 0 },
    { s: 'sneha', c: 'haan ab live Urdu, Arabic, English, French aur Spanish translate hota hai with RTL layout!', d: 6, h: 14, m: 2 },
    { s: 'omar', c: 'just tested Urdu — bilkul proper Nastaliq style right-aligned show hota hai!', d: 6, h: 14, m: 5, r: [{ u: 'sneha', e: '🎉' }] },
    { s: 'ayesha', c: 'bohot zabardast feature hai especially Roman Urdu texts ke liye!', d: 6, h: 14, m: 7 },

    { s: 'hamza', c: 'morning everyone! running test suite before class', d: 2, h: 8, m: 0 },
    { s: 'fatima', c: 'all API and authz tests green on my side', d: 2, h: 8, m: 5 },
    { s: 'bilal', c: 'Dec 10 ke baad dinner plan pakka rakhna bhaiyo aur behno', d: 1, h: 14, m: 5 },
    { s: 'hamza', c: '100% done bilal, biryani treat sneha ki taraf se after A+ lol', d: 1, h: 14, m: 8 },
    { s: 'sneha', c: 'deal hai!! bas pehle final demo clean pass kar lein 😄', d: 0, h: 3, m: 0, r: [{ u: 'hamza', e: '❤️' }, { u: 'fatima', e: '🔥' }, { u: 'bilal', e: '👏' }] },
  ];

  const generalMsgs: SeedMessageDef[] = generalDialogues.map((d, i) => ({
    key: `gen-${i + 1}`,
    sender: d.s,
    content: d.c,
    daysAgo: d.d,
    hoursAgo: d.h,
    minutesAgo: d.m,
    reactions: d.r ? d.r.map(r => ({ user: r.u, emoji: r.e })) : undefined,
  }));

  if (tufChannelMap['general']) {
    await seedChannelBatch('general', false, tufChannelMap['general'], generalMsgs);
  }

  // ----------------------------------------------------
  // C. TUF STUDY HUB: #resources, #assignments, #introductions, #exam-preparation, #group-projects
  // ----------------------------------------------------
  const resourceMsgs: SeedMessageDef[] = [
    { key: 'res-1', sender: 'laiba', content: '📚 React 19 documentation & hooks guide: https://react.dev/blog/2024/04/25/react-19', daysAgo: 26, hoursAgo: 5, minutesAgo: 0, reactions: [{ user: 'sneha', emoji: '❤️' }] },
    { key: 'res-2', sender: 'sneha', content: 'Prisma + PostgreSQL relational schema reference: https://www.prisma.io/docs/guides/database/postgresql', daysAgo: 25, hoursAgo: 4, minutesAgo: 20 },
    { key: 'res-3', sender: 'zain', content: 'PostgreSQL 18 indexing deep dive: https://www.postgresql.org/docs/current/indexes.html', daysAgo: 24, hoursAgo: 3, minutesAgo: 10 },
    { key: 'res-4', sender: 'ali', content: 'WebRTC MDN reference for peer audio tracks: https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection', daysAgo: 23, hoursAgo: 6, minutesAgo: 40 },
    { key: 'res-5', sender: 'abdullah', content: 'Tailwind CSS v4 dark palette notes — super helpful for matching Discord #313338 / #2b2d31 / #1e1f22.', daysAgo: 22, hoursAgo: 2, minutesAgo: 15 },
    { key: 'res-6', sender: 'hira', content: 'Uploaded Big-O complexity + Dynamic Programming cheat sheet for DSA midterm revision.', daysAgo: 21, hoursAgo: 7, minutesAgo: 0 },
    { key: 'res-7', sender: 'fatima', content: 'Vitest + Supertest cookie auth testing examples: https://vitest.dev/guide/', daysAgo: 20, hoursAgo: 4, minutesAgo: 30 },
    { key: 'res-8', sender: 'zainab', content: 'Normalization 1NF to BCNF solved examples (university lab handout).', daysAgo: 19, hoursAgo: 5, minutesAgo: 10 },
    { key: 'res-9', sender: 'mahnoor', content: 'Socket.IO v4 rooms & reconnection handling patterns.', daysAgo: 17, hoursAgo: 8, minutesAgo: 25 },
    { key: 'res-10', sender: 'omar', content: 'thank you everyone for compiling these links, saved me hours before quiz!', daysAgo: 11, hoursAgo: 7, minutesAgo: 35 },
  ];
  if (tufChannelMap['resources']) {
    await seedChannelBatch('resources', false, tufChannelMap['resources'], resourceMsgs);
  }

  const assignmentMsgs: SeedMessageDef[] = [
    { key: 'asg-1', sender: 'omar', content: 'did anyone finish the database part?', daysAgo: 16, hoursAgo: 14, minutesAgo: 0 },
    { key: 'asg-2', sender: 'hamza', content: 'almost, still getting an error with prisma migrate', daysAgo: 16, hoursAgo: 14, minutesAgo: 2, replyToKey: 'asg-1' },
    { key: 'asg-3', sender: 'fatima', content: 'what error?', daysAgo: 16, hoursAgo: 14, minutesAgo: 3, replyToKey: 'asg-2' },
    { key: 'asg-4', sender: 'hamza', content: 'migration fails when i run it again on port 5434', daysAgo: 16, hoursAgo: 14, minutesAgo: 4, replyToKey: 'asg-3' },
    { key: 'asg-5', sender: 'sneha', content: 'did you check if the table already exists or db:push is cleaner?', daysAgo: 16, hoursAgo: 14, minutesAgo: 5, replyToKey: 'asg-4' },
    { key: 'asg-6', sender: 'hamza', content: 'wait that might actually be it 😭', daysAgo: 16, hoursAgo: 14, minutesAgo: 6, replyToKey: 'asg-5' },
    { key: 'asg-7', sender: 'fatima', content: 'check the migration history first', daysAgo: 16, hoursAgo: 14, minutesAgo: 7, replyToKey: 'asg-6' },
    { key: 'asg-8', sender: 'hamza', content: 'yep fixed it!', daysAgo: 16, hoursAgo: 14, minutesAgo: 10, replyToKey: 'asg-7' },
    { key: 'asg-9', sender: 'sneha', content: 'niceee', daysAgo: 16, hoursAgo: 14, minutesAgo: 11, replyToKey: 'asg-8', reactions: [{ user: 'hamza', emoji: '🔥' }] },
    { key: 'asg-10', sender: 'ayesha', content: 'kia Q3 mein bcrypt password hash karna zaroori hai?', daysAgo: 15, hoursAgo: 10, minutesAgo: 5 },
    { key: 'asg-11', sender: 'sneha', content: 'haan bcryptjs use karo with 10 salt rounds', daysAgo: 15, hoursAgo: 10, minutesAgo: 7, replyToKey: 'asg-10' },
    { key: 'asg-12', sender: 'hira', content: 'confirming: plain text passwords get automatic deduction in evaluation rubric.', daysAgo: 15, hoursAgo: 10, minutesAgo: 12 },
  ];
  if (tufChannelMap['assignments']) {
    await seedChannelBatch('assignments', false, tufChannelMap['assignments'], assignmentMsgs);
  }

  const introMsgs: SeedMessageDef[] = [
    { key: 'int-1', sender: 'sneha', content: 'Assalam o Alaikum! I am Sneha Ali, sole student developer of this Discord Clone platform.', daysAgo: 28, hoursAgo: 6, minutesAgo: 0, reactions: [{ user: 'hamza', emoji: '👋' }, { user: 'fatima', emoji: '🚀' }] },
    { key: 'int-2', sender: 'hamza', content: 'Salam! Hamza Ahmed here — CS senior, mostly into backend, PostgreSQL, and chai.', daysAgo: 28, hoursAgo: 5, minutesAgo: 30 },
    { key: 'int-3', sender: 'fatima', content: 'Hey all, Fatima Zahra! React/TypeScript frontend dev and QA tester.', daysAgo: 28, hoursAgo: 5, minutesAgo: 0 },
    { key: 'int-4', sender: 'bilal', content: 'Yo Bilal Hassan in the chat 🎮 CS undergrad, catch me in voice channels after 10 PM.', daysAgo: 28, hoursAgo: 4, minutesAgo: 20 },
    { key: 'int-5', sender: 'ayesha', content: 'Salam! Ayesha Khan, Software Engineering. Love organizing study sprints in Focus Rooms.', daysAgo: 28, hoursAgo: 3, minutesAgo: 40 },
    { key: 'int-6', sender: 'hira', content: 'Hi everyone! Hira Malik, Algorithms TA — ping me whenever you are stuck on graphs or DP.', daysAgo: 28, hoursAgo: 3, minutesAgo: 10 },
    { key: 'int-7', sender: 'abdullah', content: 'Salam! Abdullah Raza here. Systems, Linux, Docker, and campus biryani hunter.', daysAgo: 28, hoursAgo: 2, minutesAgo: 50 },
    { key: 'int-8', sender: 'mahnoor', content: 'Hey! Mahnoor Sheikh — Data Science & ML labs, usually studying with midnight chai.', daysAgo: 28, hoursAgo: 2, minutesAgo: 15 },
    { key: 'int-9', sender: 'zain', content: 'Salam guys, Zain Ali. Full-stack & DevOps, captain of CS cricket team!', daysAgo: 28, hoursAgo: 1, minutesAgo: 30 },
    { key: 'int-10', sender: 'ali', content: 'Hey everyone, Ali Raza! REST APIs, testing, and avoiding morning traffic.', daysAgo: 28, hoursAgo: 1, minutesAgo: 0 },
    { key: 'int-11', sender: 'laiba', content: 'Salam! Laiba Noor here — UX polish, lecture notes, and slide design.', daysAgo: 27, hoursAgo: 18, minutesAgo: 0 },
    { key: 'int-12', sender: 'zainab', content: 'Salam! Zainab Tariq — PostgreSQL query tuning and relational schemas.', daysAgo: 27, hoursAgo: 17, minutesAgo: 30 },
    { key: 'int-13', sender: 'omar', content: 'Hey guys! Omar Farooq, learning full-stack TypeScript this semester!', daysAgo: 27, hoursAgo: 16, minutesAgo: 40 },
  ];
  if (tufChannelMap['introductions']) {
    await seedChannelBatch('introductions', false, tufChannelMap['introductions'], introMsgs);
  }

  const examMsgs: SeedMessageDef[] = [
    { key: 'exm-1', sender: 'hira', content: 'Midterm past paper tip: focus on B-Tree height bounds and Dijkstra edge relaxation complexity.', daysAgo: 14, hoursAgo: 10, minutesAgo: 0 },
    { key: 'exm-2', sender: 'hamza', content: 'Remember ACID properties: Atomicity, Consistency, Isolation, Durability — comes in almost every paper!', daysAgo: 13, hoursAgo: 12, minutesAgo: 0 },
    { key: 'exm-3', sender: 'mahnoor', content: 'Does anyone have last year OS scheduling numerical solutions?', daysAgo: 12, hoursAgo: 16, minutesAgo: 0 },
    { key: 'exm-4', sender: 'abdullah', content: 'sending my solved notebook pics after evening class!', daysAgo: 12, hoursAgo: 15, minutesAgo: 45 },
  ];
  if (tufChannelMap['exam-preparation']) {
    await seedChannelBatch('exam-preparation', false, tufChannelMap['exam-preparation'], examMsgs);
  }

  const projMsgs: SeedMessageDef[] = [
    { key: 'prj-1', sender: 'sneha', content: 'Coordinating final integration for our Discord Clone platform here. Branch: Dev/sneha -> main.', daysAgo: 24, hoursAgo: 8, minutesAgo: 0, reactions: [{ user: 'fatima', emoji: '👍' }] },
    { key: 'prj-2', sender: 'hamza', content: 'Verified PostgreSQL 18 schema & Prisma client generation in CI workflow.', daysAgo: 20, hoursAgo: 6, minutesAgo: 5 },
    { key: 'prj-3', sender: 'fatima', content: 'Playwright multi-user E2E tests confirm Socket.IO delivery and Focus Room timer sync.', daysAgo: 16, hoursAgo: 6, minutesAgo: 10 },
  ];
  if (tufChannelMap['group-projects']) {
    await seedChannelBatch('group-projects', false, tufChannelMap['group-projects'], projMsgs);
  }

  // Developer Community channels
  if (devChannelMap['rules']) {
    await seedChannelBatch('dev-rules', false, devChannelMap['rules'], [
      { key: 'devr-1', sender: 'sneha', content: 'Welcome to Developer Community! Keep PRs clean, include typechecks, and respect peer code reviews.', daysAgo: 20, hoursAgo: 5, minutesAgo: 0 },
    ]);
  }
  if (devChannelMap['typescript']) {
    await seedChannelBatch('typescript', false, devChannelMap['typescript'], [
      { key: 'ts-1', sender: 'sneha', content: 'Always share Zod schemas from @discord-clone/shared so API and React types never drift.', daysAgo: 10, hoursAgo: 4, minutesAgo: 0 },
      { key: 'ts-2', sender: 'ali', content: 'Agreed! `z.infer<typeof Schema>` saves writing duplicate interfaces.', daysAgo: 10, hoursAgo: 3, minutesAgo: 45 },
    ]);
  }
  if (devChannelMap['react']) {
    await seedChannelBatch('react', false, devChannelMap['react'], [
      { key: 'rea-1', sender: 'fatima', content: 'Zustand stores keep WebRTC peer state outside React render cycles for clean audio stability.', daysAgo: 8, hoursAgo: 5, minutesAgo: 0 },
      { key: 'rea-2', sender: 'abdullah', content: 'Tailwind v4 theme tokens make Discord exact color matching effortless.', daysAgo: 8, hoursAgo: 4, minutesAgo: 30 },
    ]);
  }
  if (devChannelMap['node-backend']) {
    await seedChannelBatch('node-backend', false, devChannelMap['node-backend'], [
      { key: 'nod-1', sender: 'hamza', content: 'PostgreSQL 18 on port 5434 with pg connection pool runs smoothly in parallel tests.', daysAgo: 7, hoursAgo: 6, minutesAgo: 0 },
      { key: 'nod-2', sender: 'zain', content: 'httpOnly cookies + sameSite lax prevent XSS session token leaks.', daysAgo: 7, hoursAgo: 5, minutesAgo: 40 },
    ]);
  }

  // ----------------------------------------------------
  // I. SIX REALISTIC DIRECT MESSAGE CONVERSATIONS (Phase 5)
  // + Ayesha DM + FYP Group Conversation
  // ----------------------------------------------------
  const dmSnehaHamza = await getOrCreateDm('sneha', 'hamza');
  const dmSnehaFatima = await getOrCreateDm('sneha', 'fatima');
  const dmSnehaBilal = await getOrCreateDm('sneha', 'bilal');
  const dmSnehaHira = await getOrCreateDm('sneha', 'hira');
  const dmSnehaAbdullah = await getOrCreateDm('sneha', 'abdullah');
  const dmSnehaMahnoor = await getOrCreateDm('sneha', 'mahnoor');
  const dmSnehaAyesha = await getOrCreateDm('sneha', 'ayesha');
  const groupDmFyp = await getOrCreateGroupDm('FYP Squad (TUF)', ['sneha', 'hamza', 'fatima', 'abdullah']);

  // 1. Hamza Ahmed <-> Sneha (36 natural messages over 6 days)
  const dmHamzaMsgs: SeedMessageDef[] = [
    { key: 'dmh-1', sender: 'hamza', content: 'salam sneha, aaj DBMS lab mein sir ne ER diagram check karwaya?', daysAgo: 6, hoursAgo: 15, minutesAgo: 30 },
    { key: 'dmh-2', sender: 'sneha', content: 'walaikum assalam! haan check karwaya, bas normalization pe 2 points bole thay improve karne ke', daysAgo: 6, hoursAgo: 15, minutesAgo: 25 },
    { key: 'dmh-3', sender: 'hamza', content: 'acha sahi, meri file toh abhi pending hai Friday slot mein', daysAgo: 6, hoursAgo: 15, minutesAgo: 20 },
    { key: 'dmh-4', sender: 'sneha', content: 'bhej dena mujhe raat ko, main ek nazar dekh loon gi 3NF ke liye', daysAgo: 6, hoursAgo: 15, minutesAgo: 18, reactions: [{ user: 'hamza', emoji: '🙏' }] },
    { key: 'dmh-5', sender: 'hamza', content: 'thank you yaar lifesaver', daysAgo: 6, hoursAgo: 15, minutesAgo: 15 },

    { key: 'dmh-6', sender: 'hamza', content: 'btw canteen mein garam samose aaye hain break pe aa rahi ho?', daysAgo: 5, hoursAgo: 12, minutesAgo: 45 },
    { key: 'dmh-7', sender: 'sneha', content: 'main CS block 2nd floor pe hoon abhi, 5 min mein neeche aati hoon', daysAgo: 5, hoursAgo: 12, minutesAgo: 42 },
    { key: 'dmh-8', sender: 'hamza', content: 'chutney wale rakhwa diye hain', daysAgo: 5, hoursAgo: 12, minutesAgo: 40 },
    { key: 'dmh-9', sender: 'sneha', content: 'bestt 😂', daysAgo: 5, hoursAgo: 12, minutesAgo: 38 },

    { key: 'dmh-10', sender: 'sneha', content: 'hamza prisma client build error aa raha tha actions pe, dekhna zara', daysAgo: 4, hoursAgo: 22, minutesAgo: 50 },
    { key: 'dmh-11', sender: 'hamza', content: 'haan github workflow log dekha tha maine', daysAgo: 4, hoursAgo: 22, minutesAgo: 46 },
    { key: 'dmh-12', sender: 'hamza', content: 'typecheck se pehle prisma generate run karna parega', daysAgo: 4, hoursAgo: 22, minutesAgo: 45 },
    { key: 'dmh-13', sender: 'sneha', content: 'haan exactly wohi fix kiya aur CI green ho gaya!', daysAgo: 4, hoursAgo: 22, minutesAgo: 40, replyToKey: 'dmh-12', reactions: [{ user: 'hamza', emoji: '🔥' }] },
    { key: 'dmh-14', sender: 'hamza', content: 'heavyyy, kal viva prep bhi start karni hai phir', daysAgo: 4, hoursAgo: 22, minutesAgo: 35 },

    { key: 'dmh-15', sender: 'hamza', content: 'yaar kal uni aa rahi ho?', daysAgo: 3, hoursAgo: 19, minutesAgo: 20 },
    { key: 'dmh-16', sender: 'sneha', content: 'haan probably, kyun?', daysAgo: 3, hoursAgo: 19, minutesAgo: 17 },
    { key: 'dmh-17', sender: 'hamza', content: 'assignment ka kuch scene discuss karna tha', daysAgo: 3, hoursAgo: 19, minutesAgo: 15 },
    { key: 'dmh-18', sender: 'sneha', content: 'discord pe kar lete hain na 😭', daysAgo: 3, hoursAgo: 19, minutesAgo: 14 },
    { key: 'dmh-19', sender: 'hamza', content: 'acha 9 baje call?', daysAgo: 3, hoursAgo: 19, minutesAgo: 12 },
    { key: 'dmh-20', sender: 'sneha', content: 'done', daysAgo: 3, hoursAgo: 19, minutesAgo: 10 },
    { key: 'dmh-21', sender: 'hamza', content: 'General Voice mein aa jana jab free ho', daysAgo: 3, hoursAgo: 18, minutesAgo: 55 },
    { key: 'dmh-22', sender: 'sneha', content: 'bas chai bana ke aayi 2 min', daysAgo: 3, hoursAgo: 18, minutesAgo: 50 },

    { key: 'dmh-23', sender: 'hamza', content: 'sunday morning cricket rakh rahe hain ground mein, aaoge sab?', daysAgo: 2, hoursAgo: 14, minutesAgo: 30 },
    { key: 'dmh-24', sender: 'sneha', content: 'weekend pe main slides final karoon gi lekin evening tea ke liye join kar loon gi', daysAgo: 2, hoursAgo: 14, minutesAgo: 20 },
    { key: 'dmh-25', sender: 'hamza', content: 'chalo done, bilal aur zain ko batting pe laga diya hai', daysAgo: 2, hoursAgo: 14, minutesAgo: 15 },
    { key: 'dmh-26', sender: 'sneha', content: 'haha bilal toh first ball pe out hota hai', daysAgo: 2, hoursAgo: 14, minutesAgo: 10, reactions: [{ user: 'hamza', emoji: '😂' }] },
    { key: 'dmh-27', sender: 'hamza', content: 'shhh usay mat batana 😂', daysAgo: 2, hoursAgo: 14, minutesAgo: 8 },

    { key: 'dmh-28', sender: 'sneha', content: 'FYP documentation ke screenshots lene hain aaj XAMPP build se', daysAgo: 1, hoursAgo: 16, minutesAgo: 40 },
    { key: 'dmh-29', sender: 'hamza', content: 'han badge position wala fix check kiya maine, bilkul real discord jaisa lag raha hai ab', daysAgo: 1, hoursAgo: 16, minutesAgo: 32 },
    { key: 'dmh-30', sender: 'sneha', content: 'shukriya! ab bas translation aur focus room edge cases polish kar rahi hoon', daysAgo: 1, hoursAgo: 16, minutesAgo: 25 },
    { key: 'dmh-31', sender: 'hamza', content: 'Exam Focus timer pehle expire ho ke reload loop mein ja raha tha na?', daysAgo: 1, hoursAgo: 16, minutesAgo: 20 },
    { key: 'dmh-32', sender: 'sneha', content: 'haan! refresh callback poora server reset kar deta tha, woh pakar liya bug', daysAgo: 1, hoursAgo: 16, minutesAgo: 15 },
    { key: 'dmh-33', sender: 'hamza', content: 'kamaal catch hai tbh', daysAgo: 1, hoursAgo: 16, minutesAgo: 10, reactions: [{ user: 'sneha', emoji: '✨' }] },

    { key: 'dmh-34', sender: 'hamza', content: 'subah 10 baje SE department ke bahar milte hain?', daysAgo: 0, hoursAgo: 5, minutesAgo: 40 },
    { key: 'dmh-35', sender: 'sneha', content: 'haan done, laptop charger bhi le aana please mera room mein reh gaya shayad', daysAgo: 0, hoursAgo: 5, minutesAgo: 32 },
    { key: 'dmh-36', sender: 'hamza', content: 'rakha hai bag mein, tension not', daysAgo: 0, hoursAgo: 5, minutesAgo: 25 },
  ];

  // 2. Fatima Zahra <-> Sneha (34 natural messages over 5 days)
  const dmFatimaMsgs: SeedMessageDef[] = [
    { key: 'dmf-1', sender: 'fatima', content: 'sneha help 😭 ye CSS flexbox sidebar 1280px pe shrink kyun ho raha hai?', daysAgo: 5, hoursAgo: 23, minutesAgo: 40 },
    { key: 'dmf-2', sender: 'sneha', content: 'shrink-0 lagaya hai parent container pe?', daysAgo: 5, hoursAgo: 23, minutesAgo: 36 },
    { key: 'dmf-3', sender: 'fatima', content: 'ohhh w-240px pe shrink-0 miss kar diya tha', daysAgo: 5, hoursAgo: 23, minutesAgo: 33 },
    { key: 'dmf-4', sender: 'fatima', content: 'fixed!! 2 ghante se pagalon ki tarah inspect element khola hua tha', daysAgo: 5, hoursAgo: 23, minutesAgo: 28, reactions: [{ user: 'sneha', emoji: '💀' }] },
    { key: 'dmf-5', sender: 'sneha', content: 'classic flexbox trap hai ye haha', daysAgo: 5, hoursAgo: 23, minutesAgo: 25 },

    { key: 'dmf-6', sender: 'sneha', content: 'btw Systems Limited ke internship portal pe apply kiya?', daysAgo: 4, hoursAgo: 15, minutesAgo: 20 },
    { key: 'dmf-7', sender: 'fatima', content: 'haan kal raat ko resume submit kiya! tumne kiya?', daysAgo: 4, hoursAgo: 15, minutesAgo: 15 },
    { key: 'dmf-8', sender: 'sneha', content: 'haan Friday ko kiya tha, React + Node stack mention kiya hai CV pe', daysAgo: 4, hoursAgo: 15, minutesAgo: 10 },
    { key: 'dmf-9', sender: 'fatima', content: 'nicee, Discord Clone link zaroor lagana portfolio mein, strong project hai', daysAgo: 4, hoursAgo: 15, minutesAgo: 6, reactions: [{ user: 'sneha', emoji: '❤️' }] },
    { key: 'dmf-10', sender: 'sneha', content: 'InshaAllah! Arbisoft ki bhi test date aane wali hai next week', daysAgo: 4, hoursAgo: 15, minutesAgo: 2 },
    { key: 'dmf-11', sender: 'fatima', content: 'dono ek saath crack karenge interview 🎯', daysAgo: 4, hoursAgo: 14, minutesAgo: 58 },

    { key: 'dmf-12', sender: 'fatima', content: 'LeetCode pe aaj 3 medium problems kiye aur brain fry ho gaya', daysAgo: 3, hoursAgo: 17, minutesAgo: 45 },
    { key: 'dmf-13', sender: 'sneha', content: 'kaunse topics? DP?', daysAgo: 3, hoursAgo: 17, minutesAgo: 40 },
    { key: 'dmf-14', sender: 'fatima', content: 'sliding window aur tree BFS — edge cases hi nahi khatam hote', daysAgo: 3, hoursAgo: 17, minutesAgo: 36 },
    { key: 'dmf-15', sender: 'sneha', content: 'sliding window toh phir bhi theek hai, DP memoization rula deti hai', daysAgo: 3, hoursAgo: 17, minutesAgo: 30 },
    { key: 'dmf-16', sender: 'fatima', content: 'coffee peete hain kal library ke bahar wale stall se', daysAgo: 3, hoursAgo: 17, minutesAgo: 25 },
    { key: 'dmf-17', sender: 'sneha', content: 'done! 1:30 PM break mein', daysAgo: 3, hoursAgo: 17, minutesAgo: 20 },

    { key: 'dmf-18', sender: 'fatima', content: 'yaar translation UI dekha maine abhi, jab message Urdu mein translate hota hai toh alignment left kyun rehti hai?', daysAgo: 2, hoursAgo: 20, minutesAgo: 30 },
    { key: 'dmf-19', sender: 'sneha', content: 'good catch! dir="rtl" missing tha translated block pe, woh add kar rahi hoon', daysAgo: 2, hoursAgo: 20, minutesAgo: 25 },
    { key: 'dmf-20', sender: 'fatima', content: 'aur per-message language dropdown bhi add kar lo, har bar settings kholna annoying lagta hai', daysAgo: 2, hoursAgo: 20, minutesAgo: 20 },
    { key: 'dmf-21', sender: 'sneha', content: 'bilkul! inline pill ya small selector rakhte hain message card ke andar', daysAgo: 2, hoursAgo: 20, minutesAgo: 15, replyToKey: 'dmf-20', reactions: [{ user: 'fatima', emoji: '👍' }] },
    { key: 'dmf-22', sender: 'fatima', content: 'that will feel so smooth', daysAgo: 2, hoursAgo: 20, minutesAgo: 12 },

    { key: 'dmf-23', sender: 'sneha', content: 'fatima tumhare paas Web Engineering ke quiz 3 ke notes hain?', daysAgo: 1, hoursAgo: 11, minutesAgo: 40 },
    { key: 'dmf-24', sender: 'fatima', content: 'haan tablet pe GoodNotes mein save hain, pdf export kar ke bhejti hoon', daysAgo: 1, hoursAgo: 11, minutesAgo: 35 },
    { key: 'dmf-25', sender: 'sneha', content: 'thank youuu lifesaver!', daysAgo: 1, hoursAgo: 11, minutesAgo: 30 },
    { key: 'dmf-26', sender: 'fatima', content: 'lecture 9 wala REST caching part zaroor parh lena, sir wahi se dete hain mostly', daysAgo: 1, hoursAgo: 11, minutesAgo: 22 },
    { key: 'dmf-27', sender: 'sneha', content: 'noted 💯', daysAgo: 1, hoursAgo: 11, minutesAgo: 18 },

    { key: 'dmf-28', sender: 'fatima', content: 'sneha online ho? QA test suite chala rahi hoon main', daysAgo: 0, hoursAgo: 3, minutesAgo: 50 },
    { key: 'dmf-29', sender: 'fatima', content: 'message edit karne ke baad translation cache invalidate ho raha hai cleanly', daysAgo: 0, hoursAgo: 3, minutesAgo: 45 },
    { key: 'dmf-30', sender: 'sneha', content: 'awesome! UI tests bhi double check karna DM sidebar ke saath', daysAgo: 0, hoursAgo: 3, minutesAgo: 40 },
    { key: 'dmf-31', sender: 'fatima', content: 'kar rahi hoon, abhi 6 new Pakistani DMs bhi check karte hain', daysAgo: 0, hoursAgo: 2, minutesAgo: 10 },
    { key: 'dmf-32', sender: 'fatima', content: 'waise aaj uni ke baad Gloria Jeans ya chai dhaba?', daysAgo: 0, hoursAgo: 1, minutesAgo: 25 },
    { key: 'dmf-33', sender: 'fatima', content: 'ayesha aur hira bhi pooch rahi thin', daysAgo: 0, hoursAgo: 1, minutesAgo: 22 },
    { key: 'dmf-34', sender: 'fatima', content: 'reply karna jab free ho!!', daysAgo: 0, hoursAgo: 1, minutesAgo: 20 },
  ];

  // 3. Bilal Hassan <-> Sneha (38 natural messages over 7 days)
  const dmBilalMsgs: SeedMessageDef[] = [
    { key: 'dmb-1', sender: 'bilal', content: 'salam sneha, OS lab ki assignment PDF bhej do please agar paas hai', daysAgo: 7, hoursAgo: 18, minutesAgo: 15 },
    { key: 'dmb-2', sender: 'sneha', content: 'walaikum assalam bilal, wait drive link dhoond ke bhejti hoon', daysAgo: 7, hoursAgo: 18, minutesAgo: 10 },
    { key: 'dmb-3', sender: 'sneha', content: 'portal pe Lab_06_Scheduling.pdf ke naam se uploaded hai, main bhi #resources mein daal deti hoon', daysAgo: 7, hoursAgo: 18, minutesAgo: 5 },
    { key: 'dmb-4', sender: 'bilal', content: 'legend ho yaar shukriya!! 🙌', daysAgo: 7, hoursAgo: 18, minutesAgo: 2 },

    { key: 'dmb-5', sender: 'bilal', content: 'aaj 8:30 wali class mein attendance lagi?', daysAgo: 6, hoursAgo: 10, minutesAgo: 20 },
    { key: 'dmb-6', sender: 'sneha', content: 'haan bhai sir ne exact 8:35 pe register band kar diya tha 😭', daysAgo: 6, hoursAgo: 10, minutesAgo: 15 },
    { key: 'dmb-7', sender: 'bilal', content: 'rip meri 78% reh gayi ab 💀', daysAgo: 6, hoursAgo: 10, minutesAgo: 12, reactions: [{ user: 'sneha', emoji: '😭' }] },
    { key: 'dmb-8', sender: 'sneha', content: 'ab baqi lectures miss mat karna warna short attendance notice aa jaye ga', daysAgo: 6, hoursAgo: 10, minutesAgo: 8 },
    { key: 'dmb-9', sender: 'bilal', content: 'haan pakka alarm 7 baje ka laga raha hoon roz', daysAgo: 6, hoursAgo: 10, minutesAgo: 5 },

    { key: 'dmb-10', sender: 'bilal', content: 'PTCL ne aaj phir jaan nikaal di hai, 240ms ping aa raha hai match mein', daysAgo: 5, hoursAgo: 23, minutesAgo: 15 },
    { key: 'dmb-11', sender: 'sneha', content: 'hostel wifi ya ghar wala?', daysAgo: 5, hoursAgo: 23, minutesAgo: 10 },
    { key: 'dmb-12', sender: 'bilal', content: 'ghar wala fiber bhi barish ke baad ro raha hai', daysAgo: 5, hoursAgo: 23, minutesAgo: 8 },
    { key: 'dmb-13', sender: 'bilal', content: 'team mujhe report karne wali hai lol', daysAgo: 5, hoursAgo: 23, minutesAgo: 6 },
    { key: 'dmb-14', sender: 'sneha', content: 'Valorant kam khelo aur compiler project kar lo thora 😂', daysAgo: 5, hoursAgo: 23, minutesAgo: 2, replyToKey: 'dmb-13' },
    { key: 'dmb-15', sender: 'bilal', content: 'bhai 10 baje ke baad gamer hours hote hain, assignment uske baad', daysAgo: 5, hoursAgo: 22, minutesAgo: 58 },

    { key: 'dmb-16', sender: 'bilal', content: 'sneha tumhare campus ke bahar wala naya burger spot try kiya?', daysAgo: 4, hoursAgo: 14, minutesAgo: 30 },
    { key: 'dmb-17', sender: 'sneha', content: 'woh smash burger wala? haan loaded fries bohot achi thin unki', daysAgo: 4, hoursAgo: 14, minutesAgo: 25 },
    { key: 'dmb-18', sender: 'bilal', content: 'chalo Thursday ko free slot mein chalte hain hamza aur abdullah ko bhi le kar', daysAgo: 4, hoursAgo: 14, minutesAgo: 20, reactions: [{ user: 'sneha', emoji: '🍔' }] },
    { key: 'dmb-19', sender: 'sneha', content: '12:30 break mein done!', daysAgo: 4, hoursAgo: 14, minutesAgo: 15 },

    { key: 'dmb-20', sender: 'bilal', content: 'yar git branch conflict aa gaya hai pull karte waqt', daysAgo: 3, hoursAgo: 16, minutesAgo: 40 },
    { key: 'dmb-21', sender: 'sneha', content: 'git status bhejo screenshot ya paste karo', daysAgo: 3, hoursAgo: 16, minutesAgo: 36 },
    { key: 'dmb-22', sender: 'bilal', content: 'untracked working tree files would be overwritten by merge bol raha hai', daysAgo: 3, hoursAgo: 16, minutesAgo: 32 },
    { key: 'dmb-23', sender: 'sneha', content: 'pehle `git stash` karo, phir `git pull`, phir `git stash pop`', daysAgo: 3, hoursAgo: 16, minutesAgo: 29 },
    { key: 'dmb-24', sender: 'bilal', content: 'ohhh clean merge ho gaya! thank you senior dev sahiba 🫡', daysAgo: 3, hoursAgo: 16, minutesAgo: 24, reactions: [{ user: 'sneha', emoji: '😄' }] },
    { key: 'dmb-25', sender: 'sneha', content: 'haha anytime', daysAgo: 3, hoursAgo: 16, minutesAgo: 20 },

    { key: 'dmb-26', sender: 'bilal', content: 'match dekha kal raat wala Pakistan ka?', daysAgo: 2, hoursAgo: 11, minutesAgo: 45 },
    { key: 'dmb-27', sender: 'sneha', content: 'last 2 overs dekhe bas, heart attack scene tha full 😭', daysAgo: 2, hoursAgo: 11, minutesAgo: 40 },
    { key: 'dmb-28', sender: 'bilal', content: 'sach mein yaar, last ball pe jeet gaye shukar hai', daysAgo: 2, hoursAgo: 11, minutesAgo: 35 },
    { key: 'dmb-29', sender: 'bilal', content: 'mera laptop screen ke aage se uth ke room mein nach raha tha lol', daysAgo: 2, hoursAgo: 11, minutesAgo: 33 },
    { key: 'dmb-30', sender: 'sneha', content: 'classic Pakistani cricket fan energy haha', daysAgo: 2, hoursAgo: 11, minutesAgo: 28 },

    { key: 'dmb-31', sender: 'bilal', content: 'aaj General Voice mein gaming/study session hai raat 10 baje?', daysAgo: 1, hoursAgo: 19, minutesAgo: 15 },
    { key: 'dmb-32', sender: 'sneha', content: 'study session hoga 9 se 10 Focus Room mein, uske baad tum log game kar lena', daysAgo: 1, hoursAgo: 19, minutesAgo: 10 },
    { key: 'dmb-33', sender: 'bilal', content: 'deal! Pomodoro mein 25 min baithun ga shayad kuch parh hi loon', daysAgo: 1, hoursAgo: 19, minutesAgo: 5 },
    { key: 'dmb-34', sender: 'sneha', content: 'haha good progress 😄', daysAgo: 1, hoursAgo: 19, minutesAgo: 2 },

    { key: 'dmb-35', sender: 'bilal', content: 'sneha final demo kab hai tumhara? 10 Dec?', daysAgo: 0, hoursAgo: 4, minutesAgo: 15 },
    { key: 'dmb-36', sender: 'sneha', content: 'haan December 10! bas final polish aur QA chal rahi hai', daysAgo: 0, hoursAgo: 4, minutesAgo: 10 },
    { key: 'dmb-37', sender: 'bilal', content: 'zabardast! btw aaj OS sir ne lab submission Friday tak extend kar di hai 🎉', daysAgo: 0, hoursAgo: 0, minutesAgo: 45 },
    { key: 'dmb-38', sender: 'bilal', content: 'shukar hai thora saans aaya, ab raat ko Valo 10 baje?', daysAgo: 0, hoursAgo: 0, minutesAgo: 43 },
  ];

  // 4. Hira Malik <-> Sneha (30 natural messages over 5 days)
  const dmHiraMsgs: SeedMessageDef[] = [
    { key: 'dmhi-1', sender: 'sneha', content: 'salam Hira! Algo quiz 3 ke syllabus mein Bellman-Ford included hai?', daysAgo: 5, hoursAgo: 14, minutesAgo: 20 },
    { key: 'dmhi-2', sender: 'hira', content: 'walaikum assalam Sneha! haan Dijkstra + Bellman-Ford dono hain, Floyd-Warshall next quiz mein hoga', daysAgo: 5, hoursAgo: 14, minutesAgo: 15 },
    { key: 'dmhi-3', sender: 'sneha', content: 'shukar hai, negative weight cycles wale numericals thore tricky lag rahe thay', daysAgo: 5, hoursAgo: 14, minutesAgo: 10 },
    { key: 'dmhi-4', sender: 'hira', content: 'office hours mein aa jana 4 baje, 10 min mein dry run clear karwa doon gi', daysAgo: 5, hoursAgo: 14, minutesAgo: 5, reactions: [{ user: 'sneha', emoji: '❤️' }] },

    { key: 'dmhi-5', sender: 'hira', content: 'sneha kal main bookstore pe notes rakhwa ke aayi hoon photocopy wale ke paas', daysAgo: 4, hoursAgo: 11, minutesAgo: 30 },
    { key: 'dmhi-6', sender: 'sneha', content: 'oh thank you!! main 1 baje le loon gi break mein', daysAgo: 4, hoursAgo: 11, minutesAgo: 25 },
    { key: 'dmhi-7', sender: 'hira', content: 'bold marker se jo examples underline hain unpe extra focus rakhna', daysAgo: 4, hoursAgo: 11, minutesAgo: 20 },
    { key: 'dmhi-8', sender: 'sneha', content: 'done noted 👍', daysAgo: 4, hoursAgo: 11, minutesAgo: 16 },

    { key: 'dmhi-9', sender: 'hira', content: 'yaar finals ki date sheet dekh li?? 3 exams back to back hain 😭', daysAgo: 3, hoursAgo: 16, minutesAgo: 40 },
    { key: 'dmhi-10', sender: 'sneha', content: 'haan dekhi abhi!! OS, DB aur Algo consecutive days pe rakh diye hain', daysAgo: 3, hoursAgo: 16, minutesAgo: 35 },
    { key: 'dmhi-11', sender: 'hira', content: 'CR se baat ki thi reschedule ki lekin mushkil lag raha hai', daysAgo: 3, hoursAgo: 16, minutesAgo: 30 },
    { key: 'dmhi-12', sender: 'sneha', content: 'koi nahi abhi se Pomodoro Focus Room mein daily 2-2 ghante split kar lete hain', daysAgo: 3, hoursAgo: 16, minutesAgo: 25 },
    { key: 'dmhi-13', sender: 'hira', content: 'haan best strategy yehi hai, end night cramming se nahi hoga', daysAgo: 3, hoursAgo: 16, minutesAgo: 20 },

    { key: 'dmhi-14', sender: 'sneha', content: 'Hira quiz marks upload ho gaye LMS pe!', daysAgo: 2, hoursAgo: 13, minutesAgo: 15 },
    { key: 'dmhi-15', sender: 'hira', content: 'han abhi check kiye, class avg kaafi behtar tha is baar!', daysAgo: 2, hoursAgo: 13, minutesAgo: 10 },
    { key: 'dmhi-16', sender: 'sneha', content: '9.5/10 aaye mere!! woh negative cycle example bilkul wohi aaya jo tumne samjhaya tha 🎉', daysAgo: 2, hoursAgo: 13, minutesAgo: 5, reactions: [{ user: 'hira', emoji: '🎉' }] },
    { key: 'dmhi-17', sender: 'hira', content: 'MashaAllah congrats Sneha!! well deserved', daysAgo: 2, hoursAgo: 13, minutesAgo: 2 },

    { key: 'dmhi-18', sender: 'hira', content: 'kal Focus Room mein DP practice session rakhna hai shaam 6 baje?', daysAgo: 1, hoursAgo: 18, minutesAgo: 30 },
    { key: 'dmhi-19', sender: 'sneha', content: 'haan zaroor, ayesha aur hamza ko bhi ping kar deti hoon', daysAgo: 1, hoursAgo: 18, minutesAgo: 25 },
    { key: 'dmhi-20', sender: 'hira', content: 'great! knapsack aur LCS ke classic questions solve karenge', daysAgo: 1, hoursAgo: 18, minutesAgo: 20 },
    { key: 'dmhi-21', sender: 'sneha', content: 'done see you in Deep Work room', daysAgo: 1, hoursAgo: 18, minutesAgo: 15 },

    { key: 'dmhi-22', sender: 'hira', content: 'btw tumhara Discord Clone bohot functional ho gaya hai ab, TA demo ke liye perfect lag raha hai', daysAgo: 0, hoursAgo: 9, minutesAgo: 45 },
    { key: 'dmhi-23', sender: 'sneha', content: 'thank you so much Hira! Bas 6 DMs, Urdu translation aur Focus Room polish kar rahi thi', daysAgo: 0, hoursAgo: 9, minutesAgo: 40 },
    { key: 'dmhi-24', sender: 'hira', content: 'translation feature Urdu RTL mein bohot clean dikhta hai, international collab ke liye bhi acha point hai viva mein', daysAgo: 0, hoursAgo: 9, minutesAgo: 35 },
    { key: 'dmhi-25', sender: 'sneha', content: 'haan bilkul wohi highlight karna hai evaluation mein', daysAgo: 0, hoursAgo: 9, minutesAgo: 30 },
    { key: 'dmhi-26', sender: 'hira', content: 'good luck Sneha! coffee pe milein ge finals ke baad', daysAgo: 0, hoursAgo: 9, minutesAgo: 25 },
    { key: 'dmhi-27', sender: 'sneha', content: 'pakka InshaAllah!', daysAgo: 0, hoursAgo: 9, minutesAgo: 20 },
    { key: 'dmhi-28', sender: 'hira', content: 'abhi main Algo lab sheets check kar rahi hoon, shaam ko call pe baat hoti hai', daysAgo: 0, hoursAgo: 9, minutesAgo: 15 },
    { key: 'dmhi-29', sender: 'sneha', content: 'sure take care!', daysAgo: 0, hoursAgo: 9, minutesAgo: 12 },
    { key: 'dmhi-30', sender: 'hira', content: 'Allah Hafiz 👋', daysAgo: 0, hoursAgo: 9, minutesAgo: 10 },
  ];

  // 5. Abdullah Raza <-> Sneha (32 natural messages over 6 days)
  const dmAbdullahMsgs: SeedMessageDef[] = [
    { key: 'dma-1', sender: 'abdullah', content: 'salam sneha, mera Docker container Postgres port 5432 pe bind kar raha tha bar bar, tera 5434 pe kaise hai?', daysAgo: 6, hoursAgo: 20, minutesAgo: 40 },
    { key: 'dma-2', sender: 'sneha', content: 'walaikum assalam! `.env` mein DATABASE_URL port 5434 check karo aur postgres daemon `-p 5434` se start hota hai', daysAgo: 6, hoursAgo: 20, minutesAgo: 35 },
    { key: 'dma-3', sender: 'abdullah', content: 'ohhh mere local windows service 5432 pe chal rahi thi is liye clash ho raha tha', daysAgo: 6, hoursAgo: 20, minutesAgo: 30 },
    { key: 'dma-4', sender: 'abdullah', content: 'ab 5434 pe seed run kiya toh 1 second mein chal gaya, shukriya!!', daysAgo: 6, hoursAgo: 20, minutesAgo: 25, reactions: [{ user: 'sneha', emoji: '🚀' }] },

    { key: 'dma-5', sender: 'abdullah', content: 'hostel mein aaj coding night hai, student biryani order kar rahe hain — campus aaogi ya parcel bhejoon? 😂', daysAgo: 5, hoursAgo: 21, minutesAgo: 15 },
    { key: 'dma-6', sender: 'sneha', content: 'haha enjoy karo bhai, main ghar se hi WebSockets debug kar rahi hoon', daysAgo: 5, hoursAgo: 21, minutesAgo: 10 },
    { key: 'dma-7', sender: 'abdullah', content: 'aloo wali boti ya chicken tikka?', daysAgo: 5, hoursAgo: 21, minutesAgo: 8 },
    { key: 'dma-8', sender: 'sneha', content: 'biryani mein aloo toh mandatory hai bhai, ispe debate nahi hoti 😤', daysAgo: 5, hoursAgo: 21, minutesAgo: 5, reactions: [{ user: 'abdullah', emoji: '💯' }] },
    { key: 'dma-9', sender: 'abdullah', content: 'finally someone with taste!! bilal toh bina aloo ke mangwata hai', daysAgo: 5, hoursAgo: 21, minutesAgo: 2 },

    { key: 'dma-10', sender: 'sneha', content: 'abdullah CS lab 2 mein black Lenovo Type-C charger dekha tha?', daysAgo: 4, hoursAgo: 15, minutesAgo: 40 },
    { key: 'dma-11', sender: 'abdullah', content: 'wait lab attendent ke desk pe ek charger para tha 2 baje! main check karta hoon ja ke', daysAgo: 4, hoursAgo: 15, minutesAgo: 35 },
    { key: 'dma-12', sender: 'abdullah', content: 'haan mil gaya! 65W Lenovo hai na? maine apne bag mein rakh liya hai safe', daysAgo: 4, hoursAgo: 15, minutesAgo: 20, reactions: [{ user: 'sneha', emoji: '🙏' }] },
    { key: 'dma-13', sender: 'sneha', content: 'UFFF THANK YOU SO MUCH!! pura weekend barbaad ho jata warna', daysAgo: 4, hoursAgo: 15, minutesAgo: 18 },
    { key: 'dma-14', sender: 'abdullah', content: 'kal subah campus mein de doon ga', daysAgo: 4, hoursAgo: 15, minutesAgo: 15 },

    { key: 'dma-15', sender: 'abdullah', content: 'next month hackathon aa raha hai Lahore mein, team bana rahe hain', daysAgo: 3, hoursAgo: 13, minutesAgo: 30 },
    { key: 'dma-16', sender: 'sneha', content: 'kaun kaun hai team mein?', daysAgo: 3, hoursAgo: 13, minutesAgo: 25 },
    { key: 'dma-17', sender: 'abdullah', content: 'main, hamza aur fatima — full-stack + DevOps slot open hai, join karo na!', daysAgo: 3, hoursAgo: 13, minutesAgo: 20 },
    { key: 'dma-18', sender: 'sneha', content: 'Dec 10 final submission ke baad bilkul free hoon, count me in!', daysAgo: 3, hoursAgo: 13, minutesAgo: 15 },
    { key: 'dma-19', sender: 'abdullah', content: 'heavyyy scene on hai phir 🔥', daysAgo: 3, hoursAgo: 13, minutesAgo: 12 },

    { key: 'dma-20', sender: 'abdullah', content: 'yar XAMPP Apache config check ki thi maine, `httpd-discord-clone.conf` alag rakhna bohot clean approach hai', daysAgo: 2, hoursAgo: 17, minutesAgo: 50 },
    { key: 'dma-21', sender: 'sneha', content: 'haan taake dusre laptop pe copy karte waqt existing XAMPP sites break na hon', daysAgo: 2, hoursAgo: 17, minutesAgo: 45 },
    { key: 'dma-22', sender: 'abdullah', content: 'smart engineering hai ngl', daysAgo: 2, hoursAgo: 17, minutesAgo: 40 },

    { key: 'dma-23', sender: 'sneha', content: 'CN assignment mein subnetting wala table complete kar liya?', daysAgo: 1, hoursAgo: 12, minutesAgo: 30 },
    { key: 'dma-24', sender: 'abdullah', content: 'haan /26 aur /27 ke masks calculate kiye abhi, verify kar lein?', daysAgo: 1, hoursAgo: 12, minutesAgo: 25 },
    { key: 'dma-25', sender: 'sneha', content: 'haan 64 aur 32 block size aata hai, last host broadcast - 1', daysAgo: 1, hoursAgo: 12, minutesAgo: 20 },
    { key: 'dma-26', sender: 'abdullah', content: 'same answers aa rahe hain! ab bas Word file format karni hai', daysAgo: 1, hoursAgo: 12, minutesAgo: 15 },

    { key: 'dma-27', sender: 'abdullah', content: 'aaj shaam 5 baje chai dhabay pe baithak hai?', daysAgo: 0, hoursAgo: 7, minutesAgo: 30 },
    { key: 'dma-28', sender: 'sneha', content: 'haan lab ke baad aati hoon 15 min ke liye', daysAgo: 0, hoursAgo: 7, minutesAgo: 25 },
    { key: 'dma-29', sender: 'abdullah', content: 'done elaichi chai order kar ke rakhon ga', daysAgo: 0, hoursAgo: 7, minutesAgo: 20 },
    { key: 'dma-30', sender: 'sneha', content: 'perfect see you!', daysAgo: 0, hoursAgo: 7, minutesAgo: 18 },
    { key: 'dma-31', sender: 'abdullah', content: 'waise DM sidebar UI polish ho gaya toh screenshot bhejna dekhna hai', daysAgo: 0, hoursAgo: 6, minutesAgo: 10 },
    { key: 'dma-32', sender: 'sneha', content: 'abhi push kar ke demo link dikhati hoon!', daysAgo: 0, hoursAgo: 6, minutesAgo: 5 },
  ];

  // 6. Mahnoor Sheikh <-> Sneha (28 natural messages over 4 days)
  const dmMahnoorMsgs: SeedMessageDef[] = [
    { key: 'dmm-1', sender: 'mahnoor', content: 'salam sneha! kal Tuesday Data Science lecture mein kya parhaya sir ne? meri tabiyat theek nahi thi', daysAgo: 4, hoursAgo: 14, minutesAgo: 30 },
    { key: 'dmm-2', sender: 'sneha', content: 'walaikum assalam Mahnoor! hope you feel better now ❤️ sir ne Random Forest vs Gradient Boosting cover kiya tha', daysAgo: 4, hoursAgo: 14, minutesAgo: 24 },
    { key: 'dmm-3', sender: 'mahnoor', content: 'oh acha, koi lab task announce toh nahi kiya?', daysAgo: 4, hoursAgo: 14, minutesAgo: 20 },
    { key: 'dmm-4', sender: 'sneha', content: 'sirf Titanic dataset pe feature engineering clean kar ke laani hai next Monday tak', daysAgo: 4, hoursAgo: 14, minutesAgo: 15 },
    { key: 'dmm-5', sender: 'mahnoor', content: 'thank youu! class notes ki pic bhej dena jab ghar pohncho', daysAgo: 4, hoursAgo: 14, minutesAgo: 10 },
    { key: 'dmm-6', sender: 'sneha', content: 'haan 4 baje tak bhej doon gi pakka', daysAgo: 4, hoursAgo: 14, minutesAgo: 6 },

    { key: 'dmm-7', sender: 'mahnoor', content: 'sunna aaj sir ne class mein bola "ChatGPT se copy karne walon ke variables dekh ke hi pata chal jata hai" 💀', daysAgo: 3, hoursAgo: 12, minutesAgo: 40 },
    { key: 'dmm-8', sender: 'sneha', content: 'HAHAHA sach mein?? sab hans rahe hon ge', daysAgo: 3, hoursAgo: 12, minutesAgo: 35, reactions: [{ user: 'mahnoor', emoji: '😂' }] },
    { key: 'dmm-9', sender: 'mahnoor', content: 'haan bilal peeche baith ke apna code rename karne lag gaya foran 😂', daysAgo: 3, hoursAgo: 12, minutesAgo: 30 },
    { key: 'dmm-10', sender: 'sneha', content: 'classic bilal behavior lol', daysAgo: 3, hoursAgo: 12, minutesAgo: 26 },

    { key: 'dmm-11', sender: 'mahnoor', content: 'btw Jupyter notebook mein pandas warning aa rahi hai SettingWithCopyWarning', daysAgo: 2, hoursAgo: 19, minutesAgo: 40 },
    { key: 'dmm-12', sender: 'sneha', content: '`.copy()` lagao filtered dataframe pe jab subset banate ho, aur `.loc[:, col]` use karo', daysAgo: 2, hoursAgo: 19, minutesAgo: 34 },
    { key: 'dmm-13', sender: 'mahnoor', content: 'ohhh clean! warning gayi', daysAgo: 2, hoursAgo: 19, minutesAgo: 30 },
    { key: 'dmm-14', sender: 'mahnoor', content: 'chai break lete hain kal 11:30 ke baad?', daysAgo: 2, hoursAgo: 19, minutesAgo: 25 },
    { key: 'dmm-15', sender: 'sneha', content: 'yess! 11:30 slot bilkul free hai mera', daysAgo: 2, hoursAgo: 19, minutesAgo: 20 },

    { key: 'dmm-16', sender: 'mahnoor', content: 'sneha tumhari final presentation slides ka color palette kya hai?', daysAgo: 1, hoursAgo: 15, minutesAgo: 30 },
    { key: 'dmm-17', sender: 'sneha', content: 'dark charcoal `#1e1f22` background with Discord blurple `#5865f2` accents — app ke saath match karta hai', daysAgo: 1, hoursAgo: 15, minutesAgo: 25 },
    { key: 'dmm-18', sender: 'mahnoor', content: 'bohot aesthetic lagay ga projector pe!', daysAgo: 1, hoursAgo: 15, minutesAgo: 20, reactions: [{ user: 'sneha', emoji: '✨' }] },
    { key: 'dmm-19', sender: 'sneha', content: 'laiba help kar rahi hai diagrams banane mein', daysAgo: 1, hoursAgo: 15, minutesAgo: 15 },
    { key: 'dmm-20', sender: 'mahnoor', content: 'system architecture diagram zaroor rakhna start mein, examiners bohot pasand karte hain', daysAgo: 1, hoursAgo: 15, minutesAgo: 10 },
    { key: 'dmm-21', sender: 'sneha', content: 'haan Socket.IO + WebRTC + Postgres flow chart add kiya hai slide 3 pe', daysAgo: 1, hoursAgo: 15, minutesAgo: 5 },

    { key: 'dmm-22', sender: 'mahnoor', content: 'In class rn — sir ne surprise attendance li abhi, shukar hai tum log aa gaye thay', daysAgo: 0, hoursAgo: 8, minutesAgo: 20 },
    { key: 'dmm-23', sender: 'sneha', content: 'main row 3 mein hoon front pe lol', daysAgo: 0, hoursAgo: 8, minutesAgo: 15 },
    { key: 'dmm-24', sender: 'mahnoor', content: 'dekha tumhe! class ke baad notes exchange karte hain', daysAgo: 0, hoursAgo: 8, minutesAgo: 10 },
    { key: 'dmm-25', sender: 'sneha', content: 'done, DM pe hi bhej doon gi PDF', daysAgo: 0, hoursAgo: 8, minutesAgo: 6 },
    { key: 'dmm-26', sender: 'mahnoor', content: 'also tumhara Roman Urdu translation check kiya, "yaar kal uni aa rahi ho?" sahi translate hua English mein!', daysAgo: 0, hoursAgo: 4, minutesAgo: 30 },
    { key: 'dmm-27', sender: 'sneha', content: 'yayy! ab Roman Urdu aur Nastaliq dono smoothly work karte hain', daysAgo: 0, hoursAgo: 4, minutesAgo: 22 },
    { key: 'dmm-28', sender: 'mahnoor', content: 'super proud of you Sneha, rock the Dec 10 demo! 🌟', daysAgo: 0, hoursAgo: 4, minutesAgo: 18, reactions: [{ user: 'sneha', emoji: '❤️' }] },
  ];

  // 7. Ayesha Khan <-> Sneha (26 natural messages, zero robotic loops)
  const dmAyeshaMsgs: SeedMessageDef[] = [
    { key: 'dmay-1', sender: 'ayesha', content: 'Salam Sneha! kaisa chal raha hai project?', daysAgo: 10, hoursAgo: 15, minutesAgo: 0 },
    { key: 'dmay-2', sender: 'sneha', content: 'Walaikum Assalam Ayesha! Alhamdulillah bohot acha, UI aur tests final ho rahe hain', daysAgo: 10, hoursAgo: 14, minutesAgo: 56 },
    { key: 'dmay-3', sender: 'ayesha', content: 'MashaAllah! UI bohot pyari lag rahi hai, specially dark mode colors', daysAgo: 10, hoursAgo: 14, minutesAgo: 52 },
    { key: 'dmay-4', sender: 'sneha', content: 'thank youu! Tailwind v4 use kiya hai crisp spacing ke liye', daysAgo: 10, hoursAgo: 14, minutesAgo: 50 },
    { key: 'dmay-5', sender: 'ayesha', content: 'kal Focus Room mein study session karein?', daysAgo: 4, hoursAgo: 12, minutesAgo: 0 },
    { key: 'dmay-6', sender: 'sneha', content: 'haan zaroor, 3 PM free hoon main', daysAgo: 4, hoursAgo: 11, minutesAgo: 55 },
    { key: 'dmay-7', sender: 'ayesha', content: 'perfect, Pomodoro start kar ke baithte hain!', daysAgo: 4, hoursAgo: 11, minutesAgo: 50 },
    { key: 'dmay-8', sender: 'ayesha', content: 'btw aaj SE ki mam ne lecture slides LMS pe upload kin?', daysAgo: 2, hoursAgo: 10, minutesAgo: 30 },
    { key: 'dmay-9', sender: 'sneha', content: 'haan abhi check kiya 10 min pehle upload hui hain, main #resources mein daal deti hoon', daysAgo: 2, hoursAgo: 10, minutesAgo: 24 },
    { key: 'dmay-10', sender: 'ayesha', content: 'thank you yaar! InshaAllah sab bohot acha hoga Dec 10 demo mein', daysAgo: 2, hoursAgo: 10, minutesAgo: 18 },
    { key: 'dmay-11', sender: 'sneha', content: 'Ameen shukriya Ayesha ❤️', daysAgo: 2, hoursAgo: 10, minutesAgo: 15 },
  ];

  // 8. Group DM: FYP Squad (TUF) — Sneha, Hamza, Fatima, Abdullah
  const groupDmMsgs: SeedMessageDef[] = [
    { key: 'gdm-1', sender: 'sneha', content: 'Created this FYP Squad group chat for quick daily standups!', daysAgo: 5, hoursAgo: 18, minutesAgo: 0 },
    { key: 'gdm-2', sender: 'hamza', content: 'nicee ab DM alag alag nahi karna parega sab ko', daysAgo: 5, hoursAgo: 17, minutesAgo: 55 },
    { key: 'gdm-3', sender: 'fatima', content: 'React + Express integration checklist pinned rakhein idhar', daysAgo: 5, hoursAgo: 17, minutesAgo: 50 },
    { key: 'gdm-4', sender: 'abdullah', content: 'PostgreSQL backups aur XAMPP proxy scripts ready hain', daysAgo: 5, hoursAgo: 17, minutesAgo: 45 },
    { key: 'gdm-5', sender: 'sneha', content: 'sab log aaj raat 9 PM mock demo run karenge General Voice mein', daysAgo: 2, hoursAgo: 15, minutesAgo: 30, reactions: [{ user: 'hamza', emoji: '👍' }, { user: 'fatima', emoji: '🚀' }] },
    { key: 'gdm-6', sender: 'fatima', content: 'ready! multi-user socket sync aur translation sab test karte hain', daysAgo: 2, hoursAgo: 15, minutesAgo: 20 },
    { key: 'gdm-7', sender: 'abdullah', content: 'chai ready kar ke baithon ga 9 baje ☕', daysAgo: 2, hoursAgo: 15, minutesAgo: 15 },
    { key: 'gdm-8', sender: 'hamza', content: 'all green hai boss, milte hain call pe', daysAgo: 0, hoursAgo: 3, minutesAgo: 10 },
  ];

  const lastHamza = await seedChannelBatch('DM: Sneha & Hamza', true, dmSnehaHamza, dmHamzaMsgs);
  const lastFatima = await seedChannelBatch('DM: Sneha & Fatima', true, dmSnehaFatima, dmFatimaMsgs);
  const lastBilal = await seedChannelBatch('DM: Sneha & Bilal', true, dmSnehaBilal, dmBilalMsgs);
  const lastHira = await seedChannelBatch('DM: Sneha & Hira', true, dmSnehaHira, dmHiraMsgs);
  const lastAbdullah = await seedChannelBatch('DM: Sneha & Abdullah', true, dmSnehaAbdullah, dmAbdullahMsgs);
  const lastMahnoor = await seedChannelBatch('DM: Sneha & Mahnoor', true, dmSnehaMahnoor, dmMahnoorMsgs);
  await seedChannelBatch('DM: Sneha & Ayesha', true, dmSnehaAyesha, dmAyeshaMsgs);
  await seedChannelBatch('Group DM: FYP Squad (TUF)', true, groupDmFyp, groupDmMsgs);

  // Set realistic ChannelReadState for Sneha so unread badges are accurate & clean
  // Read DMs: Hamza, Hira, Abdullah, Mahnoor, Ayesha, FYP Squad -> unread = 0
  const readDmIds = [dmSnehaHamza, dmSnehaHira, dmSnehaAbdullah, dmSnehaMahnoor, dmSnehaAyesha, groupDmFyp];
  for (const dmId of readDmIds) {
    await prisma.channelReadState.upsert({
      where: { userId_directConversationId: { userId: sneha.id, directConversationId: dmId } },
      create: { userId: sneha.id, directConversationId: dmId, lastReadAt: new Date() },
      update: { lastReadAt: new Date() },
    });
  }
  // Unread DMs: Fatima (last 3 messages unread) and Bilal (last 2 messages unread)
  if (lastFatima) {
    await prisma.channelReadState.upsert({
      where: { userId_directConversationId: { userId: sneha.id, directConversationId: dmSnehaFatima } },
      create: { userId: sneha.id, directConversationId: dmSnehaFatima, lastReadAt: new Date(lastFatima.getTime() - 1000 * 60 * 90) },
      update: { lastReadAt: new Date(lastFatima.getTime() - 1000 * 60 * 90) },
    });
  }
  if (lastBilal) {
    await prisma.channelReadState.upsert({
      where: { userId_directConversationId: { userId: sneha.id, directConversationId: dmSnehaBilal } },
      create: { userId: sneha.id, directConversationId: dmSnehaBilal, lastReadAt: new Date(lastBilal.getTime() - 1000 * 60 * 60) },
      update: { lastReadAt: new Date(lastBilal.getTime() - 1000 * 60 * 60) },
    });
  }

  // Also set realistic read states for TUF Study Hub channels so unread badge is clean (not 150)
  for (const ch of tufChannels.filter(c => c.type === 'TEXT')) {
    const isUnreadDemoChannel = ch.name === 'assignments';
    const lastReadAt = isUnreadDemoChannel
      ? new Date(calcDate(15, 10, 6).getTime())
      : new Date();
    await prisma.channelReadState.upsert({
      where: { userId_channelId: { userId: sneha.id, channelId: ch.id } },
      create: { userId: sneha.id, channelId: ch.id, lastReadAt },
      update: { lastReadAt },
    });
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log('\n==================================================');
  console.log(`🎉 PAKISTANI STUDENT COMMUNITY SEEDING COMPLETE in ${duration}s!`);
  console.log(`Total Messages Seeded/Synchronized: ${totalSeeded}`);
  console.log('Distribution:');
  for (const [ch, cnt] of Object.entries(channelStats)) {
    console.log(`  - ${ch.padEnd(28)}: ${cnt} messages`);
  }
  console.log('==================================================\n');

  return { totalSeeded, channelStats };
}

if (require.main === module || process.argv[1]?.includes('seed-rich')) {
  seedRichDemonstrationData()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('Rich seeding error:', err);
      process.exit(1);
    });
}
