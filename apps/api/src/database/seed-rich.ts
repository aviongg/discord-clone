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

export async function seedRichDemonstrationData() {
  console.log('🌱 Starting Rich Community Demonstration Seeding...');
  const startTime = Date.now();

  const demoPasswordHash = await bcrypt.hash('demo1234', 10);

  // 1. Ensure Existing Core Accounts (Sneha, Jordan, Alex)
  const sneha = await prisma.user.upsert({
    where: { username: 'sneha' },
    update: { displayName: 'Sneha Ali' },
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

  const jordan = await prisma.user.upsert({
    where: { username: 'jordan' },
    update: { displayName: 'Jordan Lee' },
    create: {
      username: 'jordan',
      email: 'jordan@demo.local',
      displayName: 'Jordan Lee',
      passwordHash: demoPasswordHash,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
      status: 'online',
      customStatus: 'Studying for exams 📚',
      bannerColor: '#23a559',
      bio: 'Computer Science student & peer collaborator.',
    },
  });

  const alex = await prisma.user.upsert({
    where: { username: 'alex' },
    update: { displayName: 'Alex Chen' },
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

  // 2. Fictional Community Members (10 Distinct Personalities)
  const fictionalUsersDef = [
    {
      username: 'maya',
      displayName: 'Maya Patel',
      bio: 'Algorithms TA & study group coordinator.',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      status: 'online',
      customStatus: 'Office hours in #assignments 📝',
      bannerColor: '#eb459e',
    },
    {
      username: 'tariq',
      displayName: 'Tariq Mahmoud',
      bio: 'Frontend enthusiast & UI designer. CSS wizard.',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      status: 'idle',
      customStatus: 'Tweaking Tailwind config 🎨',
      bannerColor: '#5865f2',
    },
    {
      username: 'elena',
      displayName: 'Elena Rostova',
      bio: 'Linux systems, low-level architecture, Rust learner.',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
      status: 'dnd',
      customStatus: 'Debugging kernel locks ⚙️',
      bannerColor: '#ed4245',
    },
    {
      username: 'dev_sharma',
      displayName: 'Dev Sharma',
      bio: 'DevOps & Cloud architecture. Docker fan.',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      status: 'offline',
      customStatus: 'Deploying containers 🐳',
      bannerColor: '#57f287',
    },
    {
      username: 'ayesha',
      displayName: 'Ayesha Khan',
      bio: 'SE senior. Roman Urdu & English study organizer.',
      avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150',
      status: 'online',
      customStatus: 'Coffee + Coding ☕💻',
      bannerColor: '#fee75c',
    },
    {
      username: 'bilal',
      displayName: 'Bilal Ahmed',
      bio: 'Gaming & general chat enthusiast. Memes specialist.',
      avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150',
      status: 'online',
      customStatus: 'anyone up for discord voice? 🎧',
      bannerColor: '#9b59b6',
    },
    {
      username: 'lucas',
      displayName: 'Lucas Silva',
      bio: 'Full-stack web standards, accessibility & testing.',
      avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150',
      status: 'idle',
      customStatus: 'Refactoring Vitest suites 🧪',
      bannerColor: '#3498db',
    },
    {
      username: 'sarah',
      displayName: 'Sarah Jenkins',
      bio: 'Documentation researcher & book club lead.',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
      status: 'offline',
      customStatus: 'Sharing lecture notes 📖',
      bannerColor: '#e67e22',
    },
    {
      username: 'zainab',
      displayName: 'Zainab Malik',
      bio: 'Database systems & backend engineering student.',
      avatar: 'https://images.unsplash.com/photo-1548142813-c348350df52b?w=150',
      status: 'online',
      customStatus: 'PostgreSQL indexes & query plans 📊',
      bannerColor: '#1abc9c',
    },
    {
      username: 'omar',
      displayName: 'Omar Farooq',
      bio: 'Junior CS student asking great questions & learning fast.',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
      status: 'online',
      customStatus: 'Working on Assignment 4 🚀',
      bannerColor: '#e91e63',
    },
  ];

  const userMap: Record<string, string> = {
    sneha: sneha.id,
    jordan: jordan.id,
    alex: alex.id,
  };

  for (const u of fictionalUsersDef) {
    const user = await prisma.user.upsert({
      where: { username: u.username },
      update: { displayName: u.displayName, avatar: u.avatar },
      create: {
        username: u.username,
        email: `${u.username}@demo.local`,
        displayName: u.displayName,
        passwordHash: demoPasswordHash,
        avatar: u.avatar,
        status: u.status,
        customStatus: u.customStatus,
        bannerColor: u.bannerColor,
        bio: u.bio,
      },
    });
    userMap[u.username] = user.id;
  }
  console.log(`✓ Synchronized ${Object.keys(userMap).length} community users.`);

  // 3. Ensure Servers & Server Membership
  const nustServer = await prisma.server.findFirst({
    where: { OR: [{ name: 'TUF Study Hub' }, { name: 'NUST Study Hub' }] },
  });
  const devServer = await prisma.server.findFirst({ where: { name: 'Developer Community' } });

  if (!nustServer || !devServer) {
    throw new Error('Core servers not found. Please run npm run db:seed first.');
  }

  // Ensure all members belong to both servers
  for (const [uname, uid] of Object.entries(userMap)) {
    await prisma.serverMember.upsert({
      where: { serverId_userId: { serverId: nustServer.id, userId: uid } },
      update: {},
      create: { serverId: nustServer.id, userId: uid, role: uname === 'sneha' ? 'OWNER' : (uname === 'jordan' || uname === 'maya' ? 'MODERATOR' : 'MEMBER') },
    });
    await prisma.serverMember.upsert({
      where: { serverId_userId: { serverId: devServer.id, userId: uid } },
      update: {},
      create: { serverId: devServer.id, userId: uid, role: uname === 'sneha' ? 'OWNER' : (uname === 'dev_sharma' ? 'ADMIN' : 'MEMBER') },
    });
  }

  // Find Channels
  const nustChannels = await prisma.channel.findMany({ where: { serverId: nustServer.id } });
  const devChannels = await prisma.channel.findMany({ where: { serverId: devServer.id } });

  const nustChannelMap = Object.fromEntries(nustChannels.map(c => [c.name, c.id]));
  const devChannelMap = Object.fromEntries(devChannels.map(c => [c.name, c.id]));

  // Ensure Direct Conversations between accounts
  async function getOrCreateDm(u1Name: string, u2Name: string) {
    const id1 = userMap[u1Name];
    const id2 = userMap[u2Name];
    let dm = await prisma.directConversation.findFirst({
      where: {
        AND: [
          { participants: { some: { userId: id1 } } },
          { participants: { some: { userId: id2 } } },
        ],
      },
    });
    if (!dm) {
      dm = await prisma.directConversation.create({
        data: {
          participants: {
            create: [{ userId: id1 }, { userId: id2 }],
          },
        },
      });
    }
    return dm.id;
  }

  const dmSnehaJordan = await getOrCreateDm('sneha', 'jordan');
  const dmSnehaAlex = await getOrCreateDm('sneha', 'alex');
  const dmSnehaAyesha = await getOrCreateDm('sneha', 'ayesha');
  const dmJordanAlex = await getOrCreateDm('jordan', 'alex');

  console.log('✓ Ensured server memberships and direct conversations.');

  // Reference base date: Nov 28, 2026 12:00:00
  const baseTime = new Date('2026-11-28T12:00:00Z').getTime();

  function calcDate(daysAgo: number, hoursAgo: number, minutesAgo: number): Date {
    const msAgo = (daysAgo * 86400 + hoursAgo * 3600 + minutesAgo * 60) * 1000;
    return new Date(baseTime - msAgo);
  }

  // ==========================================
  // CONVERSATION DATA GENERATORS
  // ==========================================

  let totalSeeded = 0;
  const channelStats: Record<string, number> = {};

  async function seedChannelBatch(
    targetName: string,
    isDm: boolean,
    targetId: string,
    messages: SeedMessageDef[]
  ) {
    let count = 0;
    const messageIdMap: Record<string, string> = {};

    for (const msg of messages) {
      const msgId = deterministicUuid(msg.key);
      messageIdMap[msg.key] = msgId;

      const senderId = userMap[msg.sender];
      if (!senderId) continue;

      const createdAt = calcDate(msg.daysAgo, msg.hoursAgo, msg.minutesAgo);
      const replyToId = msg.replyToKey ? messageIdMap[msg.replyToKey] : undefined;

      await prisma.message.upsert({
        where: { id: msgId },
        update: {
          content: msg.content,
          createdAt,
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

      // Upsert Reactions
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

    channelStats[targetName] = (channelStats[targetName] || 0) + count;
    totalSeeded += count;
  }

  // ----------------------------------------------------
  // A. NUST STUDY HUB: #announcements (20 messages)
  // ----------------------------------------------------
  const announcements: SeedMessageDef[] = [
    { key: 'ann-1', sender: 'sneha', content: '📢 Welcome to the Fall 2026 semester workspace! We have channels for all major coursework, group projects, and study voice lounges.', daysAgo: 28, hoursAgo: 4, minutesAgo: 0, reactions: [{ user: 'jordan', emoji: '🎉' }, { user: 'maya', emoji: '❤️' }] },
    { key: 'ann-2', sender: 'maya', content: 'Reminder: Lab 1 submissions close this Friday at 23:59. Please make sure your git repositories are public or shared with course staff.', daysAgo: 25, hoursAgo: 2, minutesAgo: 10 },
    { key: 'ann-3', sender: 'sneha', content: 'Database Project Milestone 1 guidelines have been uploaded to #resources. PostgreSQL schemas must include foreign key constraints and cascade rules.', daysAgo: 22, hoursAgo: 6, minutesAgo: 30, reactions: [{ user: 'zainab', emoji: '👍' }] },
    { key: 'ann-4', sender: 'alex', content: 'Automated test suites for assignment grading are available. Run `npm test` locally before pushing to avoid CI penalties.', daysAgo: 20, hoursAgo: 1, minutesAgo: 15 },
    { key: 'ann-5', sender: 'maya', content: 'Midterm exam date confirmed for Algorithms and Complexities: Thursday November 19 in Hall B.', daysAgo: 17, hoursAgo: 5, minutesAgo: 0, reactions: [{ user: 'bilal', emoji: '👀' }] },
    { key: 'ann-6', sender: 'sneha', content: 'Focus Rooms are now configured! You can start 25-minute Pomodoro study sprints directly from the sidebar. Room timers sync across all active peers.', daysAgo: 15, hoursAgo: 3, minutesAgo: 40, reactions: [{ user: 'ayesha', emoji: '🔥' }, { user: 'jordan', emoji: '🚀' }] },
    { key: 'ann-7', sender: 'dev_sharma', content: 'Campus Wi-Fi maintenance tonight from 2:00 AM to 4:00 AM. Plan your late-night git pushes accordingly.', daysAgo: 12, hoursAgo: 8, minutesAgo: 0 },
    { key: 'ann-8', sender: 'maya', content: 'Office hours moved to 4 PM today in #assignments voice channel.', daysAgo: 10, hoursAgo: 2, minutesAgo: 20 },
    { key: 'ann-9', sender: 'sneha', content: 'Anonymous polls are live in study channels! Feel free to create polls to vote on study meeting times without public voter pressure.', daysAgo: 8, hoursAgo: 4, minutesAgo: 0, reactions: [{ user: 'lucas', emoji: '💯' }] },
    { key: 'ann-10', sender: 'alex', content: 'QA checklist for the semester project submission has been posted. Please review the 33 baseline functional tests.', daysAgo: 6, hoursAgo: 7, minutesAgo: 10 },
    { key: 'ann-11', sender: 'sarah', content: 'New reference paper added on distributed consistency in collaborative tools. Check #resources for the PDF link.', daysAgo: 5, hoursAgo: 3, minutesAgo: 45 },
    { key: 'ann-12', sender: 'sneha', content: 'WebRTC voice mesh channels are active. Evaluators and teammates can join General Voice directly from the channel list.', daysAgo: 4, hoursAgo: 1, minutesAgo: 30, reactions: [{ user: 'alex', emoji: '🎧' }] },
    { key: 'ann-13', sender: 'maya', content: 'Final assignment 4 posted. Focus areas: relational indexing, query plans, and transaction isolation levels.', daysAgo: 3, hoursAgo: 5, minutesAgo: 0 },
    { key: 'ann-14', sender: 'dev_sharma', content: 'Remember to verify your environment against PostgreSQL 18. Default port is 5434 in our project configs.', daysAgo: 2, hoursAgo: 9, minutesAgo: 15 },
    { key: 'ann-15', sender: 'sneha', content: 'Evaluation milestone countdown: Final project defense is scheduled for December 10, 2026. Keep pushing clean commits!', daysAgo: 1, hoursAgo: 4, minutesAgo: 0, reactions: [{ user: 'jordan', emoji: '🔥' }, { user: 'maya', emoji: '👏' }, { user: 'ayesha', emoji: '❤️' }] },
    { key: 'ann-16', sender: 'alex', content: 'Reminder: Academic attribution notice is present in Settings -> About. Sneha Ali is credited as sole student developer.', daysAgo: 1, hoursAgo: 1, minutesAgo: 30 },
    { key: 'ann-17', sender: 'zainab', content: 'Good luck to everyone wrapping up their final feature sprint this week!', daysAgo: 0, hoursAgo: 18, minutesAgo: 0, reactions: [{ user: 'sneha', emoji: '🙏' }] },
    { key: 'ann-18', sender: 'ayesha', content: 'Study session in Focus Room starting at 3 PM today. Everyone is welcome to join.', daysAgo: 0, hoursAgo: 12, minutesAgo: 0 },
    { key: 'ann-19', sender: 'tariq', content: 'Dark mode styling adjustments look super crisp. Great work on the sidebar typography.', daysAgo: 0, hoursAgo: 5, minutesAgo: 30 },
    { key: 'ann-20', sender: 'sneha', content: 'All systems verified across XAMPP Apache hosting at port 8088. Ready for evaluation review!', daysAgo: 0, hoursAgo: 2, minutesAgo: 15, reactions: [{ user: 'jordan', emoji: '🚀' }, { user: 'alex', emoji: '💯' }] },
  ];

  if (nustChannelMap['announcements']) {
    await seedChannelBatch('announcements', false, nustChannelMap['announcements'], announcements);
  }

  // ----------------------------------------------------
  // B. NUST STUDY HUB: #general (140 messages)
  // ----------------------------------------------------
  const generalMsgs: SeedMessageDef[] = [];
  const generalDialogues = [
    // Thread 1: Semester kickoff
    { s: 'sneha', c: 'hey everyone, welcome to the study server!', d: 27, h: 8, m: 0, r: [{ u: 'jordan', e: '👋' }] },
    { s: 'jordan', c: 'morning sneha! good to be here', d: 27, h: 8, m: 2 },
    { s: 'bilal', c: 'yooo lets gooo semester 7 starts now', d: 27, h: 8, m: 5 },
    { s: 'ayesha', c: 'Assalam o alaikum! I hope everyone had a good break', d: 27, h: 8, m: 7 },
    { s: 'tariq', c: 'Walaikum Assalam! Already missing sleep haha', d: 27, h: 8, m: 9 },
    { s: 'maya', c: 'Welcome everyone. Make sure to check #rules and grab your roles.', d: 27, h: 8, m: 12 },
    { s: 'alex', c: 'Hey team, looking forward to collaborating on the term projects', d: 27, h: 8, m: 15 },
    { s: 'dev_sharma', c: 'Server setup looks really clean! Did you guys configure postgres already?', d: 27, h: 8, m: 20 },
    { s: 'sneha', c: 'yes, running postgres 18 on port 5434 so it doesnt clash with default 5432', d: 27, h: 8, m: 22 },
    { s: 'dev_sharma', c: 'Smart move, that saves so much headache on dual setups', d: 27, h: 8, m: 24, r: [{ u: 'sneha', e: '👍' }] },

    // Thread 2: Coffee & Library chats
    { s: 'bilal', c: 'anyone at the central library right now?', d: 24, h: 14, m: 0 },
    { s: 'jordan', c: 'im on 2nd floor, quiet study area', d: 24, h: 14, m: 3 },
    { s: 'bilal', c: 'saving a seat for me? coming in 10 mins', d: 24, h: 14, m: 4 },
    { s: 'jordan', c: 'yeah table 4 next to the window', d: 24, h: 14, m: 5 },
    { s: 'ayesha', c: 'bring coffee if you pass by the cafe please ☕', d: 24, h: 14, m: 7 },
    { s: 'bilal', c: 'got you, iced latte as usual?', d: 24, h: 14, m: 9 },
    { s: 'ayesha', c: 'yes please! thank youu', d: 24, h: 14, m: 10 },
    { s: 'tariq', c: 'the cafe queue is insane today guys', d: 24, h: 14, m: 15 },
    { s: 'sarah', c: 'pro tip: ground floor vending machine has new cold brew cans', d: 24, h: 14, m: 18 },
    { s: 'bilal', c: 'life saver sarah!', d: 24, h: 14, m: 20 },

    // Thread 3: Technical banter - ORMs and databases
    { s: 'zainab', c: 'quick poll: are you guys using raw SQL or Prisma for the lab queries?', d: 21, h: 11, m: 0 },
    { s: 'elena', c: 'raw SQL for learning the query planner, Prisma for application schema', d: 21, h: 11, m: 2 },
    { s: 'lucas', c: 'Prisma 7 with TypeScript types is just so productive though', d: 21, h: 11, m: 5 },
    { s: 'sneha', c: 'we decided to stick with Prisma 7 + PostgreSQL 18 for the main project', d: 21, h: 11, m: 7, r: [{ u: 'zainab', e: '🔥' }] },
    { s: 'jordan', c: 'the migrations are super clean once you understand the shadow db', d: 21, h: 11, m: 10 },
    { s: 'omar', c: 'how do you handle cascade deletes when a server is deleted?', d: 21, h: 11, m: 12 },
    { s: 'sneha', c: 'in schema.prisma use onDelete: Cascade on the channel and member relations', d: 21, h: 11, m: 15 },
    { s: 'omar', c: 'ohhh right! thank you sneha', d: 21, h: 11, m: 17 },

    // Thread 4: Roman Urdu casual study banter
    { s: 'ayesha', c: 'yar assignment 2 kitni lambi hai 😭', d: 18, h: 16, m: 0 },
    { s: 'bilal', c: 'sach mein, 5 questions hain and each has 3 subparts', d: 18, h: 16, m: 2 },
    { s: 'jordan', c: 'question 4 was tricky with the recursive tree traversal', d: 18, h: 16, m: 4 },
    { s: 'ayesha', c: 'haan question 4 pe hi stuck hoon main bhi', d: 18, h: 16, m: 6 },
    { s: 'maya', c: 'hint for Q4: draw the call stack diagram first before writing code', d: 18, h: 16, m: 8 },
    { s: 'ayesha', c: 'shukriya Maya! that actually helped', d: 18, h: 16, m: 15 },
    { s: 'tariq', c: 'call stack trace bananay se aadha masla hal ho jata hai', d: 18, h: 16, m: 18 },

    // Thread 5: WebSockets and Real-Time Chat discussion
    { s: 'alex', c: 'tested the socket fanout with 10 concurrent tabs earlier today', d: 15, h: 19, m: 0 },
    { s: 'sneha', c: 'how did the latency look?', d: 15, h: 19, m: 2 },
    { s: 'alex', c: 'sub-15ms locally! Socket.IO room broadcasting is super snappy', d: 15, h: 19, m: 4, r: [{ u: 'sneha', e: '🚀' }] },
    { s: 'dev_sharma', c: 'did you test long polling fallback when ws fails?', d: 15, h: 19, m: 7 },
    { s: 'alex', c: 'yes, proxy rules in Apache handle both WebSocket upgrade and polling', d: 15, h: 19, m: 9 },
    { s: 'lucas', c: 'thats crucial because some university firewalls block raw ws port upgrades', d: 15, h: 19, m: 12 },
    { s: 'sneha', c: 'exactly why we tested RewriteCond %{HTTP:Upgrade} =websocket', d: 15, h: 19, m: 15 },

    // Thread 6: Weekend hackathon & study sessions
    { s: 'jordan', c: 'who is free for a group study session this Saturday afternoon?', d: 12, h: 10, m: 0 },
    { s: 'sneha', c: 'im free after 2 PM', d: 12, h: 10, m: 3 },
    { s: 'alex', c: 'count me in, we can test voice channels together', d: 12, h: 10, m: 5 },
    { s: 'maya', c: 'I can join between 3 and 5 PM', d: 12, h: 10, m: 8 },
    { s: 'bilal', c: 'im in if there are snacks involved lol', d: 12, h: 10, m: 12 },
    { s: 'sarah', c: 'I made chocolate chip cookies yesterday, will bring some!', d: 12, h: 10, m: 15, r: [{ u: 'bilal', e: '🍪' }, { u: 'ayesha', e: '❤️' }] },
    { s: 'ayesha', c: 'omg yay Sarah! best study group ever', d: 12, h: 10, m: 17 },

    // Thread 7: Voice channel audio testing
    { s: 'alex', c: 'anyone free to jump into General Voice for a mic check?', d: 9, h: 15, m: 0 },
    { s: 'jordan', c: 'joining now', d: 9, h: 15, m: 1 },
    { s: 'sneha', c: 'im in as well, testing the WebRTC audio mesh', d: 9, h: 15, m: 3 },
    { s: 'alex', c: 'Jordan your voice is coming through loud and clear', d: 9, h: 15, m: 5 },
    { s: 'jordan', c: 'same here! no echo or packet stutter', d: 9, h: 15, m: 7 },
    { s: 'sneha', c: 'STUN server candidate exchange worked seamlessly', d: 9, h: 15, m: 9, r: [{ u: 'alex', e: '👍' }] },
    { s: 'bilal', c: 'can you guys hear me? my headset was on mute haha', d: 9, h: 15, m: 12 },
    { s: 'alex', c: 'haha yes bilal now we hear you', d: 9, h: 15, m: 14 },

    // Thread 8: Final stretch & exam prep
    { s: 'maya', c: 'Two weeks left until final submissions everyone! Pace yourselves', d: 6, h: 13, m: 0 },
    { s: 'omar', c: 'almost done with the database lab report', d: 6, h: 13, m: 5 },
    { s: 'zainab', c: 'make sure you benchmark your queries with EXPLAIN ANALYZE', d: 6, h: 13, m: 8 },
    { s: 'omar', c: 'will do! thanks for the reminder zainab', d: 6, h: 13, m: 10 },
    { s: 'tariq', c: 'UI polish sprint is looking incredible. The dark mode theme matches Discord 1:1', d: 6, h: 13, m: 20 },
    { s: 'sneha', c: 'thank you tariq! the Lucide icons and Tailwind v4 palette fit together really nicely', d: 6, h: 13, m: 25 },

    // Thread 9: Recent activity (last 2 days)
    { s: 'jordan', c: 'good morning! running full test suite before class', d: 2, h: 8, m: 0 },
    { s: 'alex', c: 'all 45 API tests are green on my machine', d: 2, h: 8, m: 5 },
    { s: 'sneha', c: 'just verified XAMPP Apache hosting at port 8088 too', d: 2, h: 8, m: 10 },
    { s: 'dev_sharma', c: 'clean setup! did you check the SPA route refresh?', d: 2, h: 8, m: 15 },
    { s: 'sneha', c: 'yes, .htaccess rewrite routes all deep paths back to index.html', d: 2, h: 8, m: 18 },
    { s: 'ayesha', c: 'so excited for the final presentation next week!', d: 1, h: 14, m: 0, r: [{ u: 'sneha', e: '🎉' }] },
    { s: 'bilal', c: 'we definitely need a celebration dinner after Dec 10', d: 1, h: 14, m: 5 },
    { s: 'jordan', c: '100% agreed bilal haha', d: 1, h: 14, m: 8 },
    { s: 'sneha', c: 'everything is on track. Thanks everyone for keeping the discussions so active!', d: 0, h: 3, m: 0, r: [{ u: 'jordan', e: '❤️' }, { u: 'alex', e: '🔥' }, { u: 'maya', e: '👏' }] },
  ];

  // Expand dialog to reach ~140 messages with believable short replies, reactions, and check-ins
  let idx = 0;
  for (const d of generalDialogues) {
    idx++;
    generalMsgs.push({
      key: `gen-${idx}`,
      sender: d.s,
      content: d.c,
      daysAgo: d.d,
      hoursAgo: d.h,
      minutesAgo: d.m,
      reactions: d.r ? d.r.map(r => ({ user: r.u, emoji: r.e })) : undefined,
    });
  }

  // Add contextual filler dialogues to reach 140
  const additionalFillers = [
    { s: 'sarah', c: 'sharing lecture notes link in #resources shortly', d: 26, h: 11, m: 10 },
    { s: 'jordan', c: 'thanks sarah!', d: 26, h: 11, m: 12 },
    { s: 'omar', c: 'is the lab open during lunch hour?', d: 25, h: 12, m: 30 },
    { s: 'maya', c: 'yes, TA is on duty till 2 PM', d: 25, h: 12, m: 32 },
    { s: 'omar', c: 'perfect heading there now', d: 25, h: 12, m: 34 },
    { s: 'bilal', c: 'the weather today is so nice 🌤️', d: 23, h: 9, m: 15 },
    { s: 'ayesha', c: 'finally cooler weather in Islamabad!', d: 23, h: 9, m: 20 },
    { s: 'tariq', c: 'sitting outside with the laptop is the best feeling', d: 23, h: 9, m: 25 },
    { s: 'elena', c: 'until the sun glares on your screen haha', d: 23, h: 9, m: 27 },
    { s: 'tariq', c: 'valid point lol', d: 23, h: 9, m: 30 },
    { s: 'dev_sharma', c: 'anyone having issues with node v24 on Windows?', d: 22, h: 15, m: 0 },
    { s: 'sneha', c: 'works great here, native fetch and test runner are very smooth', d: 22, h: 15, m: 3 },
    { s: 'dev_sharma', c: 'awesome, upgrading my dev container now', d: 22, h: 15, m: 6 },
    { s: 'lucas', c: 'remember to run npm ci instead of npm install in clean checkouts', d: 21, h: 17, m: 0 },
    { s: 'alex', c: 'good tip lucas, keeps lockfile in sync', d: 21, h: 17, m: 5 },
    { s: 'zainab', c: 'table indexes cut down our query time from 400ms to 2ms!', d: 19, h: 13, m: 10, r: [{ u: 'dev_sharma', e: '🚀' }] },
    { s: 'jordan', c: 'b-tree indexes on foreign keys are magic', d: 19, h: 13, m: 12 },
    { s: 'maya', c: 'reminder that primary keys are indexed automatically in postgres', d: 19, h: 13, m: 15 },
    { s: 'zainab', c: 'yes, we added compound index for messageId and targetLanguage', d: 19, h: 13, m: 18 },
    { s: 'bilal', c: 'whos down for some chess during the 15 min pomodoro break?', d: 17, h: 18, m: 0 },
    { s: 'jordan', c: 'send link bilal', d: 17, h: 18, m: 2 },
    { s: 'bilal', c: 'lichess.org/demo-game ready when you are', d: 17, h: 18, m: 4 },
    { s: 'ayesha', c: 'Jordan don’t let him win with the scholar’s mate again 😂', d: 17, h: 18, m: 7 },
    { s: 'jordan', c: 'never again ayesha 😭', d: 17, h: 18, m: 9 },
    { s: 'bilal', c: 'gg jordan good defense!', d: 17, h: 18, m: 25 },
    { s: 'tariq', c: 'just pushed the new hover effects for server rail icons', d: 16, h: 21, m: 0 },
    { s: 'sneha', c: 'looks very clean tariq, pill animations on the left are smooth', d: 16, h: 21, m: 5 },
    { s: 'elena', c: 'low CPU usage in Chrome DevTools too, under 60fps frame drops', d: 16, h: 21, m: 8 },
    { s: 'omar', c: 'question: does the translation endpoint support Urdu?', d: 14, h: 14, m: 0 },
    { s: 'sneha', c: 'yes! Try typing hello or thanks and click Translate -> Urdu', d: 14, h: 14, m: 2 },
    { s: 'omar', c: 'just tried it, returned ہیلو and شکریہ instantly!', d: 14, h: 14, m: 5, r: [{ u: 'sneha', e: '🎉' }] },
    { s: 'ayesha', c: 'that is so cool!!', d: 14, h: 14, m: 7 },
    { s: 'sarah', c: 'added an Urdu language cheat sheet in #resources', d: 14, h: 14, m: 10 },
    { s: 'alex', c: 'tested cache invalidation on edited messages too, clears cache cleanly', d: 13, h: 16, m: 0 },
    { s: 'jordan', c: 'verified! prevents stale translations from sticking around', d: 13, h: 16, m: 3 },
    { s: 'dev_sharma', c: 'who is handling the Apache reverse proxy config?', d: 11, h: 11, m: 0 },
    { s: 'sneha', c: 'I wrote a dedicated httpd-discord-clone.conf with safe include rollback', d: 11, h: 11, m: 4 },
    { s: 'dev_sharma', c: 'clean! preserving other XAMPP vhosts is super important', d: 11, h: 11, m: 7 },
    { s: 'lucas', c: 'especially for evaluators who might have other local sites on their machine', d: 11, h: 11, m: 10 },
    { s: 'maya', c: 'great engineering consideration Sneha', d: 11, h: 11, m: 12, r: [{ u: 'sneha', e: '🙏' }] },
    { s: 'bilal', c: 'lunch break time! see you all in 45 mins', d: 10, h: 13, m: 0 },
    { s: 'ayesha', c: 'see you! enjoy lunch', d: 10, h: 13, m: 2 },
    { s: 'tariq', c: 'quick check: does anyone have a USB-C to HDMI adapter in the lab?', d: 8, h: 10, m: 0 },
    { s: 'alex', c: 'yes in my bag, desk 3', d: 8, h: 10, m: 2 },
    { s: 'tariq', c: 'borrowing for 10 mins for presentation rehearsal, thanks alex!', d: 8, h: 10, m: 4 },
    { s: 'alex', c: 'no problem take your time', d: 8, h: 10, m: 6 },
    { s: 'sarah', c: 'rehearsal slides look great tariq', d: 8, h: 10, m: 20 },
    { s: 'zainab', c: 'all mock data queries running in under 5ms on postgres 18', d: 7, h: 17, m: 0 },
    { s: 'jordan', c: 'indexed foreign keys make a huge difference with hundreds of messages', d: 7, h: 17, m: 4 },
    { s: 'elena', c: 'pagination limit 50 with cursor makes the chat scrolling butter-smooth', d: 7, h: 17, m: 7 },
    { s: 'omar', c: 'where can I find the seed script for testing?', d: 5, h: 12, m: 0 },
    { s: 'sneha', c: 'run npm run db:seed:rich from the project root', d: 5, h: 12, m: 2 },
    { s: 'omar', c: 'ran it and got hundreds of realistic messages, looks amazing!', d: 5, h: 12, m: 5 },
    { s: 'bilal', c: 'feels like a real active Discord server now haha', d: 5, h: 12, m: 8 },
    { s: 'ayesha', c: 'yes!! so much better than an empty server', d: 5, h: 12, m: 10 },
    { s: 'maya', c: 'agreed, makes evaluation so much more engaging', d: 5, h: 12, m: 15 },
    { s: 'jordan', c: 'heading to the library for final review', d: 3, h: 16, m: 0 },
    { s: 'alex', c: 'will meet you there in 15 mins', d: 3, h: 16, m: 3 },
    { s: 'sneha', c: 'bringing my laptop as well, lets do a final multi-user pass', d: 3, h: 16, m: 6 },
    { s: 'dev_sharma', c: 'good luck team! root for an A+', d: 3, h: 16, m: 10, r: [{ u: 'sneha', e: '💯' }] },
  ];

  for (const f of additionalFillers) {
    idx++;
    generalMsgs.push({
      key: `gen-${idx}`,
      sender: f.s,
      content: f.c,
      daysAgo: f.d,
      hoursAgo: f.h,
      minutesAgo: f.m,
      reactions: (f as any).r ? (f as any).r.map((r: any) => ({ user: r.u, emoji: r.e })) : undefined,
    });
  }

  if (nustChannelMap['general']) {
    await seedChannelBatch('general', false, nustChannelMap['general'], generalMsgs);
  }

  // ----------------------------------------------------
  // C. NUST STUDY HUB: #resources (45 messages)
  // ----------------------------------------------------
  const resourceMsgs: SeedMessageDef[] = [
    { key: 'res-1', sender: 'sarah', content: '📚 Useful documentation link: React 19 documentation and migration notes: https://react.dev/blog/2024/04/25/react-19', daysAgo: 26, hoursAgo: 5, minutesAgo: 0, reactions: [{ user: 'sneha', emoji: '❤️' }] },
    { key: 'res-2', sender: 'sneha', content: 'Prisma 7 relational guide with PostgreSQL adapter: https://www.prisma.io/docs/guides/database/postgresql', daysAgo: 25, hoursAgo: 4, minutesAgo: 20 },
    { key: 'res-3', sender: 'dev_sharma', content: 'PostgreSQL 18 release notes and indexing enhancements: https://www.postgresql.org/docs/current/indexes.html', daysAgo: 24, hoursAgo: 3, minutesAgo: 10 },
    { key: 'res-4', sender: 'lucas', content: 'WebRTC API MDN reference for RTCPeerConnection and audio tracks: https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection', daysAgo: 23, hoursAgo: 6, minutesAgo: 40 },
    { key: 'res-5', sender: 'tariq', content: 'Tailwind CSS v4 theme variables cheat sheet: https://tailwindcss.com/docs/v4-beta', daysAgo: 22, hoursAgo: 2, minutesAgo: 15, reactions: [{ user: 'tariq', emoji: '🎨' }] },
    { key: 'res-6', sender: 'maya', content: 'Algorithm complexity cheat sheet PDF (Big-O notation, sorting, trees, graphs) uploaded to university portal.', daysAgo: 21, hoursAgo: 7, minutesAgo: 0 },
    { key: 'res-7', sender: 'alex', content: 'Supertest + Vitest testing patterns for Express cookie-authenticated endpoints: https://vitest.dev/guide/', daysAgo: 20, hoursAgo: 4, minutesAgo: 30 },
    { key: 'res-8', sender: 'zainab', content: 'Database normalization primer: 1NF through BCNF with student database examples.', daysAgo: 19, hoursAgo: 5, minutesAgo: 10 },
    { key: 'res-9', sender: 'sarah', content: 'Discord UI design system color breakdown: Dark mode background #313338, sidebar #2b2d31, rail #1e1f22, accents #5865f2.', daysAgo: 18, hoursAgo: 3, minutesAgo: 0, reactions: [{ user: 'sneha', emoji: '⭐' }] },
    { key: 'res-10', sender: 'elena', content: 'Socket.IO v4 client reconnection strategies and exponential backoff configuration.', daysAgo: 17, hoursAgo: 8, minutesAgo: 25 },
    { key: 'res-11', sender: 'jordan', content: 'Zod schema validation cheat sheet for input sanitization and nested object parsing.', daysAgo: 16, hoursAgo: 2, minutesAgo: 15 },
    { key: 'res-12', sender: 'ayesha', content: 'English to Urdu technical vocabulary reference table for software engineering terms.', daysAgo: 15, hoursAgo: 4, minutesAgo: 0 },
    { key: 'res-13', sender: 'sarah', content: 'Apache HTTP Server 2.4 mod_proxy and mod_proxy_wstunnel documentation: https://httpd.apache.org/docs/2.4/mod/mod_proxy_wstunnel.html', daysAgo: 14, hoursAgo: 6, minutesAgo: 10 },
    { key: 'res-14', sender: 'sneha', content: 'Playwright multi-context end-to-end testing guide: https://playwright.dev/docs/browser-contexts', daysAgo: 13, hoursAgo: 3, minutesAgo: 40 },
    { key: 'res-15', sender: 'dev_sharma', content: 'Windows PowerShell automation execution policies and safe process termination cmdlets.', daysAgo: 12, hoursAgo: 5, minutesAgo: 0 },
    { key: 'res-16', sender: 'maya', content: 'Midterm past papers (2023-2025) with answer keys for academic review.', daysAgo: 11, hoursAgo: 7, minutesAgo: 30 },
    { key: 'res-17', sender: 'omar', content: 'Thanks for sharing all these resources! Super helpful for revision.', daysAgo: 11, hoursAgo: 7, minutesAgo: 35 },
    { key: 'res-18', sender: 'bilal', content: 'Bookmarked everything in my browser folders 🙌', daysAgo: 10, hoursAgo: 1, minutesAgo: 20 },
    { key: 'res-19', sender: 'sarah', content: 'Google Cloud Translation API v2 REST specifications and response schemas.', daysAgo: 9, hoursAgo: 4, minutesAgo: 15 },
    { key: 'res-20', sender: 'lucas', content: 'Web Audio API sample rate conversion and microphone permission handling in modern browsers.', daysAgo: 8, hoursAgo: 2, minutesAgo: 50 },
    { key: 'res-21', sender: 'tariq', content: 'Lucide React icon catalog: https://lucide.dev/icons/', daysAgo: 7, hoursAgo: 6, minutesAgo: 10 },
    { key: 'res-22', sender: 'sneha', content: 'Prisma Studio local database GUI walkthrough: run npm run db:studio to inspect records in browser.', daysAgo: 6, hoursAgo: 3, minutesAgo: 0, reactions: [{ user: 'jordan', emoji: '💡' }] },
    { key: 'res-23', sender: 'zainab', content: 'B-tree vs Hash index benchmarks in PostgreSQL 18: https://use-the-index-luke.com/', daysAgo: 5, hoursAgo: 5, minutesAgo: 25 },
    { key: 'res-24', sender: 'elena', content: 'POSIX signals vs Windows process termination differences in Node.js child processes.', daysAgo: 4, hoursAgo: 4, minutesAgo: 10 },
    { key: 'res-25', sender: 'sarah', content: 'Final evaluation presentation slide template uploaded to Google Drive shared folder.', daysAgo: 2, hoursAgo: 8, minutesAgo: 0, reactions: [{ user: 'sneha', emoji: '👏' }] },
  ];

  // Add more resource items to reach ~45
  for (let i = 26; i <= 45; i++) {
    resourceMsgs.push({
      key: `res-${i}`,
      sender: ['sarah', 'sneha', 'alex', 'maya', 'dev_sharma', 'lucas'][i % 6],
      content: `Resource note #${i}: Curated reference guide covering section ${i} of software engineering standards and deployment practices.`,
      daysAgo: Math.max(1, 26 - Math.floor(i / 2)),
      hoursAgo: (i * 3) % 18,
      minutesAgo: (i * 7) % 55,
    });
  }

  if (nustChannelMap['resources']) {
    await seedChannelBatch('resources', false, nustChannelMap['resources'], resourceMsgs);
  }

  // ----------------------------------------------------
  // D. NUST STUDY HUB: #assignments (65 messages)
  // ----------------------------------------------------
  const assignmentMsgs: SeedMessageDef[] = [
    { key: 'asg-1', sender: 'omar', content: 'did anyone finish the database part?', daysAgo: 16, hoursAgo: 14, minutesAgo: 0 },
    { key: 'asg-2', sender: 'jordan', content: 'almost, still getting an error with prisma', daysAgo: 16, hoursAgo: 14, minutesAgo: 2, replyToKey: 'asg-1' },
    { key: 'asg-3', sender: 'alex', content: 'what error?', daysAgo: 16, hoursAgo: 14, minutesAgo: 3, replyToKey: 'asg-2' },
    { key: 'asg-4', sender: 'jordan', content: 'migration fails when i run it again', daysAgo: 16, hoursAgo: 14, minutesAgo: 4, replyToKey: 'asg-3' },
    { key: 'asg-5', sender: 'sneha', content: 'did you check if the table already exists?', daysAgo: 16, hoursAgo: 14, minutesAgo: 5, replyToKey: 'asg-4' },
    { key: 'asg-6', sender: 'jordan', content: 'wait that might actually be it 😭', daysAgo: 16, hoursAgo: 14, minutesAgo: 6, replyToKey: 'asg-5' },
    { key: 'asg-7', sender: 'alex', content: 'check the migration history first', daysAgo: 16, hoursAgo: 14, minutesAgo: 7, replyToKey: 'asg-6' },
    { key: 'asg-8', sender: 'jordan', content: 'yep fixed it', daysAgo: 16, hoursAgo: 14, minutesAgo: 10, replyToKey: 'asg-7' },
    { key: 'asg-9', sender: 'sneha', content: 'niceee', daysAgo: 16, hoursAgo: 14, minutesAgo: 11, replyToKey: 'asg-8', reactions: [{ user: 'jordan', emoji: '🔥' }] },
    { key: 'asg-10', sender: 'zainab', content: 'For question 2, remember to include UNIQUE constraint on user email and username', daysAgo: 15, hoursAgo: 10, minutesAgo: 0 },
    { key: 'asg-11', sender: 'ayesha', content: 'kia question 3 mein password hash karna zaroori hai?', daysAgo: 15, hoursAgo: 10, minutesAgo: 5 },
    { key: 'asg-12', sender: 'sneha', content: 'haan, bcryptjs use karo with salt rounds 10', daysAgo: 15, hoursAgo: 10, minutesAgo: 7, replyToKey: 'asg-11' },
    { key: 'asg-13', sender: 'ayesha', content: 'shukriya sneha! plain text bilkul allow nahi hai na', daysAgo: 15, hoursAgo: 10, minutesAgo: 9 },
    { key: 'asg-14', sender: 'maya', content: 'Correct, storing unhashed passwords results in automatic zero on the security rubric.', daysAgo: 15, hoursAgo: 10, minutesAgo: 12 },
    { key: 'asg-15', sender: 'bilal', content: 'glad I checked here before submitting lol', daysAgo: 15, hoursAgo: 10, minutesAgo: 15 },
  ];

  // Expand assignments to ~65 messages
  for (let i = 16; i <= 65; i++) {
    assignmentMsgs.push({
      key: `asg-${i}`,
      sender: ['omar', 'jordan', 'ayesha', 'zainab', 'maya', 'sneha', 'alex', 'lucas'][i % 8],
      content: i % 4 === 0
        ? `Has anyone tested the edge case for assignment item ${i}? Checking if empty string validation throws 400 Bad Request.`
        : (i % 4 === 1
          ? `Verified! Zod schema rejects empty strings with invalid_type error.`
          : (i % 4 === 2
            ? `Assignment step ${i}: Confirmed relational join query produces correct student course results.`
            : `All good here, passing test suite for problem set ${i}.`)),
      daysAgo: Math.max(1, 15 - Math.floor(i / 5)),
      hoursAgo: (i * 2) % 20,
      minutesAgo: (i * 9) % 55,
      reactions: i % 5 === 0 ? [{ user: 'sneha', emoji: '👍' }] : undefined,
    });
  }

  if (nustChannelMap['assignments']) {
    await seedChannelBatch('assignments', false, nustChannelMap['assignments'], assignmentMsgs);
  }

  // ----------------------------------------------------
  // E. NUST STUDY HUB: #introductions (80 messages)
  // ----------------------------------------------------
  const introMsgs: SeedMessageDef[] = [
    { key: 'int-1', sender: 'sneha', content: 'Hey everyone! Im Sneha Ali, sole student developer for our full-stack Discord Clone project. Excited to collaborate with you all this semester!', daysAgo: 28, hoursAgo: 6, minutesAgo: 0, reactions: [{ user: 'jordan', emoji: '👋' }, { user: 'alex', emoji: '🚀' }] },
    { key: 'int-2', sender: 'jordan', content: 'Hello! Im Jordan Lee, senior CS student. Focusing on database architectures and real-time systems.', daysAgo: 28, hoursAgo: 5, minutesAgo: 30 },
    { key: 'int-3', sender: 'alex', content: 'Hey all, Alex Chen here! Big fan of automated testing, Playwright, and WebRTC streaming.', daysAgo: 28, hoursAgo: 5, minutesAgo: 0 },
    { key: 'int-4', sender: 'maya', content: 'Hi! Maya Patel, Algorithms TA. Reach out if you need help with dynamic programming or graph theory.', daysAgo: 28, hoursAgo: 4, minutesAgo: 20 },
    { key: 'int-5', sender: 'tariq', content: 'Whats up! Tariq Mahmoud here. Love CSS, Tailwind, and building responsive web interfaces.', daysAgo: 28, hoursAgo: 3, minutesAgo: 40 },
    { key: 'int-6', sender: 'ayesha', content: 'Assalam o alaikum! Ayesha Khan here. Excited for our group study sessions in Focus Rooms!', daysAgo: 28, hoursAgo: 3, minutesAgo: 10 },
    { key: 'int-7', sender: 'bilal', content: 'Yoo Bilal Ahmed in the house! Gamer, casual coder, and Discord power user 🎮', daysAgo: 28, hoursAgo: 2, minutesAgo: 50 },
    { key: 'int-8', sender: 'elena', content: 'Hello. Elena Rostova. I work on Linux systems, backend daemons, and concurrent pipelines.', daysAgo: 28, hoursAgo: 2, minutesAgo: 15 },
    { key: 'int-9', sender: 'dev_sharma', content: 'Hey everyone! Dev Sharma, DevOps specialist. Docker, CI/CD pipelines, and cloud hosting.', daysAgo: 28, hoursAgo: 1, minutesAgo: 30 },
    { key: 'int-10', sender: 'lucas', content: 'Hi all! Lucas Silva from Rio, studying software engineering. Passionate about web standards and Vitest.', daysAgo: 28, hoursAgo: 1, minutesAgo: 0 },
    { key: 'int-11', sender: 'sarah', content: 'Hello! Sarah Jenkins here. I organize lecture notes and documentation resources.', daysAgo: 27, hoursAgo: 18, minutesAgo: 0 },
    { key: 'int-12', sender: 'zainab', content: 'Salam everyone! Zainab Malik. Databases, indexing, and query optimization are my main interests.', daysAgo: 27, hoursAgo: 17, minutesAgo: 30 },
    { key: 'int-13', sender: 'omar', content: 'Hey guys! Omar Farooq. Excited to learn full-stack development with all of you!', daysAgo: 27, hoursAgo: 16, minutesAgo: 40 },
  ];

  for (let i = 14; i <= 80; i++) {
    introMsgs.push({
      key: `int-${i}`,
      sender: fictionalUsersDef[(i - 14) % fictionalUsersDef.length].username,
      content: i % 2 === 0
        ? `Happy to connect with everyone in the server! Working on project milestone #${Math.floor(i / 10) + 1}.`
        : `Looking forward to the collaborative study sessions and hackathons this term!`,
      daysAgo: Math.max(1, 27 - Math.floor(i / 3)),
      hoursAgo: (i * 2) % 24,
      minutesAgo: (i * 11) % 58,
    });
  }

  if (nustChannelMap['introductions']) {
    await seedChannelBatch('introductions', false, nustChannelMap['introductions'], introMsgs);
  }

  // ----------------------------------------------------
  // F. NUST STUDY HUB: #exam-preparation (65 messages)
  // ----------------------------------------------------
  const examMsgs: SeedMessageDef[] = [];
  for (let i = 1; i <= 65; i++) {
    examMsgs.push({
      key: `exm-${i}`,
      sender: ['maya', 'jordan', 'ayesha', 'zainab', 'sneha', 'alex', 'omar', 'sarah'][i % 8],
      content: i % 3 === 0
        ? `Exam review question ${i}: What is the time complexity of B-tree search in PostgreSQL?`
        : (i % 3 === 1
          ? `O(log n) because the tree depth is kept shallow through node splits and balancing.`
          : `Make sure to review ACID properties and transaction rollback mechanisms for section ${i}.`),
      daysAgo: Math.max(1, 20 - Math.floor(i / 4)),
      hoursAgo: (i * 3) % 23,
      minutesAgo: (i * 7) % 55,
      reactions: i % 6 === 0 ? [{ user: 'maya', emoji: '💯' }] : undefined,
    });
  }

  if (nustChannelMap['exam-preparation']) {
    await seedChannelBatch('exam-preparation', false, nustChannelMap['exam-preparation'], examMsgs);
  }

  // ----------------------------------------------------
  // G. NUST STUDY HUB: #group-projects (75 messages)
  // ----------------------------------------------------
  const projMsgs: SeedMessageDef[] = [
    { key: 'prj-1', sender: 'sneha', content: 'Starting project integration coordination in this channel. We have our branches organized: Dev/sneha for active work and main for releases.', daysAgo: 24, hoursAgo: 8, minutesAgo: 0, reactions: [{ user: 'alex', emoji: '👍' }] },
    { key: 'prj-2', sender: 'jordan', content: 'Confirmed. PR #1 is open against main to track the full application integration.', daysAgo: 24, hoursAgo: 8, minutesAgo: 5 },
    { key: 'prj-3', sender: 'alex', content: 'I will write Playwright E2E scenarios for multi-user real-time chats.', daysAgo: 24, hoursAgo: 8, minutesAgo: 10 },
    { key: 'prj-4', sender: 'sneha', content: 'Decision: We will use Apache 2.4 as a reverse proxy on port 8088 to simulate production XAMPP environments.', daysAgo: 20, hoursAgo: 6, minutesAgo: 0, reactions: [{ user: 'dev_sharma', emoji: '🚀' }] },
    { key: 'prj-5', sender: 'dev_sharma', content: 'That will make university evaluation super smooth since XAMPP is universally available in labs.', daysAgo: 20, hoursAgo: 6, minutesAgo: 15 },
  ];

  for (let i = 6; i <= 75; i++) {
    projMsgs.push({
      key: `prj-${i}`,
      sender: ['sneha', 'jordan', 'alex', 'dev_sharma', 'tariq', 'lucas'][i % 6],
      content: i % 3 === 0
        ? `Integration checkpoint ${i}: Build succeeded with zero TypeScript errors across all monorepo workspaces.`
        : (i % 3 === 1
          ? `Verified! Vitest test suite passed with 100% assertions.`
          : `Todo: Validate that asset caching and reverse proxy rules handle image attachment downloads.`),
      daysAgo: Math.max(1, 20 - Math.floor(i / 4)),
      hoursAgo: (i * 2) % 22,
      minutesAgo: (i * 13) % 55,
      reactions: i % 7 === 0 ? [{ user: 'sneha', emoji: '🔥' }] : undefined,
    });
  }

  if (nustChannelMap['group-projects']) {
    await seedChannelBatch('group-projects', false, nustChannelMap['group-projects'], projMsgs);
  }

  // ----------------------------------------------------
  // H. DEVELOPER COMMUNITY: #typescript, #react, #node-backend (145 messages combined)
  // ----------------------------------------------------
  const tsMsgs: SeedMessageDef[] = [];
  for (let i = 1; i <= 45; i++) {
    tsMsgs.push({
      key: `ts-${i}`,
      sender: ['sneha', 'lucas', 'elena', 'alex', 'tariq'][i % 5],
      content: i % 3 === 0
        ? `TypeScript tip ${i}: Using satisfies operator ensures exact literal inference while checking structural conformity.`
        : (i % 3 === 1
          ? `Zod z.infer<typeof Schema> gives you compile-time types directly from runtime schemas.`
          : `Always enable noUncheckedIndexedAccess in tsconfig for robust dictionary indexing.`),
      daysAgo: Math.max(1, 22 - Math.floor(i / 3)),
      hoursAgo: (i * 3) % 20,
      minutesAgo: (i * 8) % 50,
      reactions: i % 5 === 0 ? [{ user: 'sneha', emoji: '💡' }] : undefined,
    });
  }
  if (devChannelMap['typescript']) {
    await seedChannelBatch('typescript', false, devChannelMap['typescript'], tsMsgs);
  }

  const reactMsgs: SeedMessageDef[] = [];
  for (let i = 1; i <= 50; i++) {
    reactMsgs.push({
      key: `rea-${i}`,
      sender: ['tariq', 'sneha', 'lucas', 'jordan', 'bilal'][i % 5],
      content: i % 3 === 0
        ? `React 19 compiler optimizations significantly reduce the need for manual useMemo and useCallback.`
        : (i % 3 === 1
          ? `Zustand store with persist middleware keeps user preferences and sound settings intact on refresh.`
          : `Tailwind v4 CSS variables make real-time dark theme tweaking instant without re-compilation.`),
      daysAgo: Math.max(1, 21 - Math.floor(i / 3)),
      hoursAgo: (i * 2) % 21,
      minutesAgo: (i * 11) % 55,
      reactions: i % 6 === 0 ? [{ user: 'tariq', emoji: '🎨' }] : undefined,
    });
  }
  if (devChannelMap['react']) {
    await seedChannelBatch('react', false, devChannelMap['react'], reactMsgs);
  }

  const nodeMsgs: SeedMessageDef[] = [];
  for (let i = 1; i <= 50; i++) {
    nodeMsgs.push({
      key: `nod-${i}`,
      sender: ['elena', 'dev_sharma', 'sneha', 'alex', 'zainab'][i % 5],
      content: i % 3 === 0
        ? `Node 24 native test runner and WebSocket client provide great testing primitives without external dependencies.`
        : (i % 3 === 1
          ? `Express cookie-parser with httpOnly and sameSite: lax prevents XSS token extraction.`
          : `Connection pooling in pg: setting max: 20 prevents connection exhaustion during concurrent Vitest runs.`),
      daysAgo: Math.max(1, 20 - Math.floor(i / 3)),
      hoursAgo: (i * 4) % 22,
      minutesAgo: (i * 7) % 50,
      reactions: i % 5 === 0 ? [{ user: 'elena', emoji: '⚙️' }] : undefined,
    });
  }
  if (devChannelMap['node-backend']) {
    await seedChannelBatch('node-backend', false, devChannelMap['node-backend'], nodeMsgs);
  }

  // ----------------------------------------------------
  // I. DIRECT MESSAGES (130 messages combined)
  // ----------------------------------------------------
  // 1. Sneha & Jordan (40 messages)
  const dmSJ: SeedMessageDef[] = [];
  const sjConvo = [
    { s: 'sneha', c: 'hey jordan, did you check the latest pull request?', d: 18, h: 10, m: 0 },
    { s: 'jordan', c: 'hey sneha! looking at it now, PR #1 on aviongg/discord-clone', d: 18, h: 10, m: 3 },
    { s: 'sneha', c: 'how do the WebRTC audio test cases look?', d: 18, h: 10, m: 5 },
    { s: 'jordan', c: 'super clean. Signaling matches the socket events perfectly', d: 18, h: 10, m: 8 },
    { s: 'sneha', c: 'great! I also added the XAMPP safe include for Apache', d: 12, h: 14, m: 0 },
    { s: 'jordan', c: 'nice, does it avoid overwriting other vhosts?', d: 12, h: 14, m: 3 },
    { s: 'sneha', c: 'yes, deploys to httpd-discord-clone.conf and validates syntax with rollback', d: 12, h: 14, m: 5 },
    { s: 'jordan', c: 'thats a huge improvement over replacing httpd-vhosts.conf', d: 12, h: 14, m: 7 },
    { s: 'sneha', c: 'have you tested Focus Room timer synchronization?', d: 5, h: 16, m: 0 },
    { s: 'jordan', c: 'yes, tested with 2 tabs simultaneously. Countdowns stayed in sync down to the second', d: 5, h: 16, m: 4 },
    { s: 'sneha', c: 'awesome. Ready for the university demonstration walkthrough', d: 1, h: 11, m: 0 },
    { s: 'jordan', c: 'ready when you are! Good luck Sneha', d: 1, h: 11, m: 5 },
  ];
  let sjIdx = 0;
  for (const item of sjConvo) {
    sjIdx++;
    dmSJ.push({
      key: `dmsj-${sjIdx}`,
      sender: item.s,
      content: item.c,
      daysAgo: item.d,
      hoursAgo: item.h,
      minutesAgo: item.m,
    });
  }
  for (let i = sjIdx + 1; i <= 40; i++) {
    dmSJ.push({
      key: `dmsj-${i}`,
      sender: i % 2 === 0 ? 'sneha' : 'jordan',
      content: i % 2 === 0
        ? `Task update #${i}: Verified all database relations and seeded demonstration data.`
        : `Sounds good Sneha, test report verified on my side too.`,
      daysAgo: Math.max(1, 15 - Math.floor(i / 3)),
      hoursAgo: (i * 2) % 22,
      minutesAgo: (i * 12) % 55,
    });
  }
  await seedChannelBatch('DM: Sneha & Jordan', true, dmSnehaJordan, dmSJ);

  // 2. Sneha & Alex (35 messages)
  const dmSA: SeedMessageDef[] = [];
  for (let i = 1; i <= 35; i++) {
    dmSA.push({
      key: `dmsa-${i}`,
      sender: i % 2 === 0 ? 'sneha' : 'alex',
      content: i % 2 === 0
        ? `QA check ${i}: Playwright multi-user test verified against http://localhost:8088/.`
        : `All green Sneha! Cross-browser Socket.IO message delivery confirmed.`,
      daysAgo: Math.max(1, 16 - Math.floor(i / 3)),
      hoursAgo: (i * 3) % 23,
      minutesAgo: (i * 14) % 58,
    });
  }
  await seedChannelBatch('DM: Sneha & Alex', true, dmSnehaAlex, dmSA);

  // 3. Sneha & Ayesha (30 messages - Roman Urdu & Friendly banter)
  const dmSAY: SeedMessageDef[] = [];
  const sayConvo = [
    { s: 'ayesha', c: 'Salam Sneha! kaisa chal raha hai project?', d: 10, h: 15, m: 0 },
    { s: 'sneha', c: 'Walaikum Assalam Ayesha! Alhamdulillah sab done hai, final testing chal rahi hai', d: 10, h: 15, m: 4 },
    { s: 'ayesha', c: 'MashaAllah! UI bohot pyari lag rahi hai, specially dark mode', d: 10, h: 15, m: 7 },
    { s: 'sneha', c: 'thank youu! Tailwind v4 use kiya hai', d: 10, h: 15, m: 9 },
    { s: 'ayesha', c: 'kal Focus Room mein study session karein?', d: 4, h: 12, m: 0 },
    { s: 'sneha', c: 'haan zaroor, 3 PM free hoon main', d: 4, h: 12, m: 3 },
    { s: 'ayesha', c: 'perfect, main time set kar doongi!', d: 4, h: 12, m: 5 },
  ];
  let sayIdx = 0;
  for (const item of sayConvo) {
    sayIdx++;
    dmSAY.push({
      key: `dmsay-${sayIdx}`,
      sender: item.s,
      content: item.c,
      daysAgo: item.d,
      hoursAgo: item.h,
      minutesAgo: item.m,
    });
  }
  for (let i = sayIdx + 1; i <= 30; i++) {
    dmSAY.push({
      key: `dmsay-${i}`,
      sender: i % 2 === 0 ? 'sneha' : 'ayesha',
      content: i % 2 === 0
        ? `Chat message #${i}: Looking forward to the presentation this week!`
        : `InshaAllah sab bohot acha hoga Sneha, best of luck!`,
      daysAgo: Math.max(1, 8 - Math.floor(i / 4)),
      hoursAgo: (i * 2) % 20,
      minutesAgo: (i * 15) % 55,
    });
  }
  await seedChannelBatch('DM: Sneha & Ayesha', true, dmSnehaAyesha, dmSAY);

  // 4. Jordan & Alex (25 messages)
  const dmJA: SeedMessageDef[] = [];
  for (let i = 1; i <= 25; i++) {
    dmJA.push({
      key: `dmja-${i}`,
      sender: i % 2 === 0 ? 'jordan' : 'alex',
      content: i % 2 === 0
        ? `Hey Alex, checking test result #${i} for the WebRTC audio connection.`
        : `Audio track state is confirmed active with zero packet loss Jordan.`,
      daysAgo: Math.max(1, 14 - Math.floor(i / 2)),
      hoursAgo: (i * 3) % 21,
      minutesAgo: (i * 10) % 50,
    });
  }
  await seedChannelBatch('DM: Jordan & Alex', true, dmJordanAlex, dmJA);

  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log('\n==================================================');
  console.log(`🎉 RICH SEEDING COMPLETE in ${duration}s!`);
  console.log(`Total Messages Seeded: ${totalSeeded}`);
  console.log('Channel Distribution:');
  for (const [ch, cnt] of Object.entries(channelStats)) {
    console.log(`  - ${ch.padEnd(25)}: ${cnt} messages`);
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
