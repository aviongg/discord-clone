import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/database/prisma';

const app = createApp();

describe('Discord Clone API Integration Tests', () => {
  let authCookie: string;
  let testServerId: string;
  let testChannelId: string;
  let testMessageId: string;
  let createdMessageId: string;
  let createdTranslatableMsgId: string;
  let testFocusRoomId: string;
  let testPollId: string;
  let testOptionId: string;

  it('GET /api/health returns 200 and healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body.version).toBe('1.0.0');
  });

  it('GET /api/ready verifies PostgreSQL connection', async () => {
    const res = await request(app).get('/api/ready');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ready');
    expect(res.body.database).toBe('connected');
  });

  it('POST /api/auth/login rejects invalid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      emailOrUsername: 'sneha',
      password: 'wrongpassword',
    });
    expect(res.status).toBe(401);
  });

  it('POST /api/auth/login succeeds with seeded user and returns cookie', async () => {
    const res = await request(app).post('/api/auth/login').send({
      emailOrUsername: 'sneha',
      password: 'demo1234',
    });
    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe('sneha');
    expect(res.headers['set-cookie']).toBeDefined();
    authCookie = res.headers['set-cookie'][0];
  });

  it('GET /api/auth/me returns current user with cookie', async () => {
    const res = await request(app).get('/api/auth/me').set('Cookie', authCookie);
    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe('sneha');
  });

  it('GET /api/servers returns user servers', async () => {
    const res = await request(app).get('/api/servers').set('Cookie', authCookie);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    testServerId = res.body[0].id;
    testChannelId = res.body[0].channels[0].id;
  });

  it('GET /api/channels/:id/messages returns messages in channel', async () => {
    const res = await request(app)
      .get(`/api/channels/${testChannelId}/messages`)
      .set('Cookie', authCookie);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    if (res.body.length > 0) {
      testMessageId = res.body[0].id;
    }
  });

  it('POST /api/channels/:id/messages sends a message', async () => {
    const res = await request(app)
      .post(`/api/channels/${testChannelId}/messages`)
      .set('Cookie', authCookie)
      .send({ content: 'Automated test message for real-time verification!' });
    expect(res.status).toBe(201);
    expect(res.body.content).toBe('Automated test message for real-time verification!');
    testMessageId = res.body.id;
    createdMessageId = res.body.id;
  });

  it('POST /api/messages/:id/reactions toggles reaction', async () => {
    if (!testMessageId) return;
    const res = await request(app)
      .post(`/api/messages/${testMessageId}/reactions`)
      .set('Cookie', authCookie)
      .send({ emoji: '👍' });
    expect(res.status).toBe(200);
    expect(res.body.reactions).toBeDefined();
  });

  it('GET /api/focus-rooms/server/:serverId retrieves focus rooms', async () => {
    const res = await request(app)
      .get(`/api/focus-rooms/server/${testServerId}`)
      .set('Cookie', authCookie);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    if (res.body.length > 0) {
      testFocusRoomId = res.body[0].id;
    }
  });

  it('POST /api/focus-rooms/:id/action updates focus room timer state', async () => {
    if (!testFocusRoomId) return;
    const res = await request(app)
      .post(`/api/focus-rooms/${testFocusRoomId}/action`)
      .set('Cookie', authCookie)
      .send({ action: 'START', phase: 'FOCUS', durationMinutes: 25 });
    expect(res.status).toBe(200);
    expect(res.body.phase).toBe('FOCUS');
    expect(res.body.remainingSeconds).toBeGreaterThan(0);
  });

  it('POST /api/polls/channel/:channelId creates an anonymous poll', async () => {
    const res = await request(app)
      .post(`/api/polls/channel/${testChannelId}`)
      .set('Cookie', authCookie)
      .send({
        question: 'Should we add voice video rooms next?',
        options: ['Yes, definitely', 'Focus on text chat polish', 'Add files support'],
      });
    expect(res.status).toBe(201);
    expect(res.body.question).toBe('Should we add voice video rooms next?');
    expect(res.body.options.length).toBe(3);
    testPollId = res.body.id;
    testOptionId = res.body.options[0].id;
  });

  it('POST /api/polls/:id/vote records anonymous vote without exposing voter identity', async () => {
    if (!testPollId || !testOptionId) return;
    const res = await request(app)
      .post(`/api/polls/${testPollId}/vote`)
      .set('Cookie', authCookie)
      .send({ optionId: testOptionId });
    expect(res.status).toBe(200);
    expect(res.body.totalVotes).toBeGreaterThanOrEqual(1);
    expect(res.body.userVotedOptionId).toBe(testOptionId);
    // Ensure no raw voter IDs are returned
    expect(res.body.votes).toBeUndefined();
  });

  it('POST /api/ai/summarize generates structured conversation summary', async () => {
    const res = await request(app)
      .post('/api/ai/summarize')
      .set('Cookie', authCookie)
      .send({ channelId: testChannelId, messageCount: 20 });
    expect(res.status).toBe(200);
    expect(res.body.overview).toBeDefined();
    expect(Array.isArray(res.body.keyDiscussionPoints)).toBe(true);
    expect(Array.isArray(res.body.importantDecisions)).toBe(true);
    expect(Array.isArray(res.body.actionItems)).toBe(true);
    expect(Array.isArray(res.body.openQuestions)).toBe(true);
  });

  it('POST /api/translations translates message with caching', async () => {
    const transMsgRes = await request(app)
      .post(`/api/channels/${testChannelId}/messages`)
      .set('Cookie', authCookie)
      .send({ content: 'how are you' });
    expect(transMsgRes.status).toBe(201);
    const translatableId = transMsgRes.body.id;
    createdTranslatableMsgId = translatableId;

    const res1 = await request(app)
      .post('/api/translations')
      .set('Cookie', authCookie)
      .send({ messageId: translatableId, targetLanguage: 'ur' });
    expect(res1.status).toBe(200);
    expect(res1.body.translatedText).toBe('آپ کیسے ہیں');
    expect(res1.body.fromCache).toBe(false);

    // Verify cache hit on second request
    const res2 = await request(app)
      .post('/api/translations')
      .set('Cookie', authCookie)
      .send({ messageId: translatableId, targetLanguage: 'ur' });
    expect(res2.status).toBe(200);
    expect(res2.body.fromCache).toBe(true);
    expect(res2.body.translatedText).toBe('آپ کیسے ہیں');
  });

  it('GET /api/focus-rooms/:id opens and stays accessible across refreshes', async () => {
    if (!testFocusRoomId) return;
    const res = await request(app)
      .get(`/api/focus-rooms/${testFocusRoomId}`)
      .set('Cookie', authCookie);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(testFocusRoomId);
    expect(Array.isArray(res.body.participants)).toBe(true);
  });

  it('GET /api/dms returns populated Pakistani DM & Group DM conversations and GET /api/dms/:id resolves', async () => {
    const listRes = await request(app).get('/api/dms').set('Cookie', authCookie);
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body)).toBe(true);
    expect(listRes.body.length).toBeGreaterThanOrEqual(6);

    const firstDm = listRes.body[0];
    const singleRes = await request(app).get(`/api/dms/${firstDm.id}`).set('Cookie', authCookie);
    expect(singleRes.status).toBe(200);
    expect(singleRes.body.id).toBe(firstDm.id);

    const msgRes = await request(app)
      .get(`/api/dms/${firstDm.id}/messages`)
      .set('Cookie', authCookie);
    expect(msgRes.status).toBe(200);
    expect(Array.isArray(msgRes.body)).toBe(true);
  });

  it('Supports threaded reply serialization (replyTo) and unread mark-read timestamps', async () => {
    const parentRes = await request(app)
      .post(`/api/channels/${testChannelId}/messages`)
      .set('Cookie', authCookie)
      .send({ content: 'Parent message for reply verification' });
    expect(parentRes.status).toBe(201);

    const replyRes = await request(app)
      .post(`/api/channels/${testChannelId}/messages`)
      .set('Cookie', authCookie)
      .send({
        content: 'Threaded reply verification',
        replyToId: parentRes.body.id,
      });
    expect(replyRes.status).toBe(201);
    expect(replyRes.body.replyToId).toBe(parentRes.body.id);
    expect(replyRes.body.replyTo?.id).toBe(parentRes.body.id);

    const markRes = await request(app)
      .post('/api/notifications/mark-read')
      .set('Cookie', authCookie)
      .send({ channelId: testChannelId });
    expect(markRes.status).toBe(200);

    const unreadRes = await request(app)
      .get('/api/notifications/unreads')
      .set('Cookie', authCookie);
    expect(unreadRes.status).toBe(200);
    expect(unreadRes.body.channelUnreads[testChannelId]).toBeUndefined();
    expect(typeof unreadRes.body.channelLastReadAt?.[testChannelId]).toBe('string');

    await prisma.message.deleteMany({
      where: { id: { in: [replyRes.body.id, parentRes.body.id] } },
    }).catch(() => {});
  });

  it('Maintains idempotent seeded Pakistani profiles and TUF Study Hub structure', async () => {
    const snehaUsers = await prisma.user.findMany({ where: { username: 'sneha' } });
    expect(snehaUsers).toHaveLength(1);
    const tufServers = await prisma.server.findMany({ where: { name: 'TUF Study Hub' } });
    expect(tufServers).toHaveLength(1);
    const obsoleteSuleman = await prisma.message.count({
      where: { content: { contains: 'Hey Suleman' } },
    });
    expect(obsoleteSuleman).toBe(0);
  });

  afterAll(async () => {
    const idsToDelete = [createdMessageId, createdTranslatableMsgId].filter(Boolean);
    if (idsToDelete.length > 0) {
      await prisma.message.deleteMany({ where: { id: { in: idsToDelete } } }).catch(() => {});
    }
    if (testPollId) {
      const poll = await prisma.poll.findUnique({ where: { id: testPollId } }).catch(() => null);
      if (poll?.messageId) {
        await prisma.message.deleteMany({ where: { id: poll.messageId } }).catch(() => {});
      }
      await prisma.poll.deleteMany({ where: { id: testPollId } }).catch(() => {});
    }
  });
});
