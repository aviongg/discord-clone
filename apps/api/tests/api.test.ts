import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('Discord Clone API Integration Tests', () => {
  let authCookie: string;
  let testServerId: string;
  let testChannelId: string;
  let testMessageId: string;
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
      emailOrUsername: 'suleman',
      password: 'wrongpassword',
    });
    expect(res.status).toBe(401);
  });

  it('POST /api/auth/login succeeds with seeded user and returns cookie', async () => {
    const res = await request(app).post('/api/auth/login').send({
      emailOrUsername: 'suleman',
      password: 'demo1234',
    });
    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe('suleman');
    expect(res.headers['set-cookie']).toBeDefined();
    authCookie = res.headers['set-cookie'][0];
  });

  it('GET /api/auth/me returns current user with cookie', async () => {
    const res = await request(app).get('/api/auth/me').set('Cookie', authCookie);
    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe('suleman');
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
    if (!testMessageId) return;
    const res1 = await request(app)
      .post('/api/translations')
      .set('Cookie', authCookie)
      .send({ messageId: testMessageId, targetLanguage: 'ur' });
    expect(res1.status).toBe(200);
    expect(res1.body.translatedText).toBeDefined();

    // Verify cache hit on second request
    const res2 = await request(app)
      .post('/api/translations')
      .set('Cookie', authCookie)
      .send({ messageId: testMessageId, targetLanguage: 'ur' });
    expect(res2.status).toBe(200);
    expect(res2.body.fromCache).toBe(true);
  });
});
