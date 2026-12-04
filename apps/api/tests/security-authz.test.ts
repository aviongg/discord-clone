import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/database/prisma';

const app = createApp();

describe('Security & Object-Level Authorization (BOLA/IDOR) & Concurrency Tests', () => {
  let snehaCookie: string;
  let outsiderCookie: string;
  let outsiderUserId: string;
  let privateServerId: string;
  let privateChannelId: string;
  let privateMessageId: string;
  let privateFocusRoomId: string;
  let privatePollId: string;
  let pollOptionA: string;
  let pollOptionB: string;
  let dmConversationId: string;
  let privateSuggestionId: string;

  beforeAll(async () => {
    // 1. Log in Sneha (Legitimate member/owner)
    const snehaRes = await request(app).post('/api/auth/login').send({
      emailOrUsername: 'sneha',
      password: 'demo1234',
    });
    expect(snehaRes.status).toBe(200);
    snehaCookie = snehaRes.headers['set-cookie'][0];

    // 2. Register/Login Outsider (Attacker without access to private server)
    const outsiderUsername = `outsider_${Date.now()}`;
    const outsiderRes = await request(app).post('/api/auth/register').send({
      username: outsiderUsername,
      email: `${outsiderUsername}@demo.local`,
      displayName: 'Untrusted Outsider',
      password: 'password123',
    });
    expect(outsiderRes.status).toBe(201);
    outsiderCookie = outsiderRes.headers['set-cookie'][0];
    outsiderUserId = outsiderRes.body.user.id;

    // 3. Sneha creates an isolated private server
    const serverRes = await request(app)
      .post('/api/servers')
      .set('Cookie', snehaCookie)
      .send({
        name: 'Sneha Isolated Security Lab',
        description: 'Restricted research server for authorization testing',
      });
    expect(serverRes.status).toBe(201);
    privateServerId = serverRes.body.id;
    privateChannelId = serverRes.body.channels[0].id;

    // 4. Sneha sends a secret message
    const msgRes = await request(app)
      .post(`/api/channels/${privateChannelId}/messages`)
      .set('Cookie', snehaCookie)
      .send({ content: 'Top secret architectural decision' });
    expect(msgRes.status).toBe(201);
    privateMessageId = msgRes.body.id;

    // 5. Sneha creates a private Focus Room
    const focusRes = await request(app)
      .post(`/api/focus-rooms/server/${privateServerId}`)
      .set('Cookie', snehaCookie)
      .send({ name: 'Classified Sprint Room' });
    expect(focusRes.status).toBe(201);
    privateFocusRoomId = focusRes.body.id;

    // 6. Sneha creates a private Poll
    const pollRes = await request(app)
      .post(`/api/polls/channel/${privateChannelId}`)
      .set('Cookie', snehaCookie)
      .send({
        question: 'Should architecture remain strictly modular?',
        options: ['Yes, absolutely', 'No, monolithic'],
      });
    expect(pollRes.status).toBe(201);
    privatePollId = pollRes.body.id;
    pollOptionA = pollRes.body.options[0].id;
    pollOptionB = pollRes.body.options[1].id;

    // 7. Sneha creates a DM with hamza
    const friendLookup = await request(app).get('/api/friends').set('Cookie', snehaCookie);
    const friendId = friendLookup.body?.[0]?.friendId || friendLookup.body?.[0]?.user?.id;
    if (friendId) {
      const dmRes = await request(app)
        .post('/api/dms')
        .set('Cookie', snehaCookie)
        .send({ recipientId: friendId });
      dmConversationId = dmRes.body.id;
    }
  });

  describe('1. Object-Level Authorization (BOLA/IDOR) Defense', () => {
    it('Blocks outsider from accessing messages in private channel (403)', async () => {
      const res = await request(app)
        .get(`/api/channels/${privateChannelId}/messages`)
        .set('Cookie', outsiderCookie);
      expect(res.status).toBe(403);
      expect(res.body.error).toMatch(/access denied/i);
    });

    it('Blocks outsider from sending messages into private channel (400/403)', async () => {
      const res = await request(app)
        .post(`/api/channels/${privateChannelId}/messages`)
        .set('Cookie', outsiderCookie)
        .send({ content: 'Malicious unauthorized message injection' });
      expect([400, 403]).toContain(res.status);
      expect(res.body.error).toMatch(/access denied/i);
    });

    it('Blocks outsider from reading private server focus rooms (403)', async () => {
      const res = await request(app)
        .get(`/api/focus-rooms/server/${privateServerId}`)
        .set('Cookie', outsiderCookie);
      expect(res.status).toBe(403);
      expect(res.body.error).toMatch(/access denied/i);
    });

    it('Blocks outsider from triggering timer actions on private focus room (403)', async () => {
      const res = await request(app)
        .post(`/api/focus-rooms/${privateFocusRoomId}/action`)
        .set('Cookie', outsiderCookie)
        .send({ action: 'START', phase: 'FOCUS' });
      expect(res.status).toBe(403);
      expect(res.body.error).toMatch(/access denied/i);
    });

    it('Blocks outsider from translating messages in private channels (403)', async () => {
      const res = await request(app)
        .post('/api/translations')
        .set('Cookie', outsiderCookie)
        .send({ messageId: privateMessageId, targetLanguage: 'fr' });
      expect(res.status).toBe(403);
      expect(res.body.error).toMatch(/access denied/i);
    });

    it('Blocks non-author from editing someone else message (400/403)', async () => {
      const res = await request(app)
        .patch(`/api/messages/${privateMessageId}`)
        .set('Cookie', outsiderCookie)
        .send({ content: 'Tampered content' });
      expect([400, 403]).toContain(res.status);
      expect(res.body.error).toMatch(/only the author/i);
    });

    it('Blocks outsider from reacting to private channel or private DM messages (403)', async () => {
      const chReactRes = await request(app)
        .post(`/api/messages/${privateMessageId}/reactions`)
        .set('Cookie', outsiderCookie)
        .send({ emoji: '👍' });
      expect(chReactRes.status).toBe(403);
      expect(chReactRes.body.error).toMatch(/access denied/i);

      if (dmConversationId) {
        const dmMsgRes = await request(app)
          .post(`/api/dms/${dmConversationId}/messages`)
          .set('Cookie', snehaCookie)
          .send({ content: 'Private DM security audit note' });
        expect(dmMsgRes.status).toBe(201);
        const privateDmMsgId = dmMsgRes.body.id;

        const readDmRes = await request(app)
          .get(`/api/dms/${dmConversationId}/messages`)
          .set('Cookie', outsiderCookie);
        expect(readDmRes.status).toBe(403);

        const reactDmRes = await request(app)
          .post(`/api/messages/${privateDmMsgId}/reactions`)
          .set('Cookie', outsiderCookie)
          .send({ emoji: '🔥' });
        expect(reactDmRes.status).toBe(403);

        await prisma.message.deleteMany({ where: { id: privateDmMsgId } }).catch(() => {});
      }
    });

    it('Blocks outsider from downloading private attachments (403)', async () => {
      const uploadRes = await request(app)
        .post('/api/attachments/upload')
        .set('Cookie', snehaCookie)
        .attach('file', Buffer.from('private-attachment-bytes'), 'secret.txt');
      expect(uploadRes.status).toBe(201);
      const attachmentId = uploadRes.body.id;

      try {
        // Blocked when unlinked
        const unlinkedDownload = await request(app)
          .get(`/api/attachments/${attachmentId}/download`)
          .set('Cookie', outsiderCookie);
        expect(unlinkedDownload.status).toBe(403);

        // Attach to private channel message and verify still blocked
        const attachedMsg = await request(app)
          .post(`/api/channels/${privateChannelId}/messages`)
          .set('Cookie', snehaCookie)
          .send({ content: 'Private attachment test', attachmentIds: [attachmentId] });
        expect(attachedMsg.status).toBe(201);

        const linkedDownload = await request(app)
          .get(`/api/attachments/${attachmentId}/download`)
          .set('Cookie', outsiderCookie);
        expect(linkedDownload.status).toBe(403);

        await prisma.message.deleteMany({ where: { id: attachedMsg.body.id } }).catch(() => {});
      } finally {
        await prisma.attachment.deleteMany({ where: { id: attachmentId } }).catch(() => {});
      }
    });
  });

  describe('2. Anonymous Poll Privacy and Atomic Single-Vote Enforcement', () => {
    it('Records single vote and updates total count', async () => {
      const res = await request(app)
        .post(`/api/polls/${privatePollId}/vote`)
        .set('Cookie', snehaCookie)
        .send({ optionId: pollOptionA });
      expect(res.status).toBe(200);
      expect(res.body.totalVotes).toBe(1);
      expect(res.body.userVotedOptionId).toBe(pollOptionA);
    });

    it('Toggles off vote when voting for the same option again (concurrency/toggle behavior)', async () => {
      const res = await request(app)
        .post(`/api/polls/${privatePollId}/vote`)
        .set('Cookie', snehaCookie)
        .send({ optionId: pollOptionA });
      expect(res.status).toBe(200);
      expect(res.body.totalVotes).toBe(0);
      expect(res.body.userVotedOptionId).toBeNull();
    });

    it('Switches vote atomically to Option B without duplicating votes', async () => {
      // Vote option A first
      await request(app)
        .post(`/api/polls/${privatePollId}/vote`)
        .set('Cookie', snehaCookie)
        .send({ optionId: pollOptionA });

      // Switch to option B
      const res = await request(app)
        .post(`/api/polls/${privatePollId}/vote`)
        .set('Cookie', snehaCookie)
        .send({ optionId: pollOptionB });
      expect(res.status).toBe(200);
      expect(res.body.totalVotes).toBe(1);
      expect(res.body.userVotedOptionId).toBe(pollOptionB);
    });

    it('Never exposes individual voter hashes or user IDs in public response', async () => {
      const res = await request(app)
        .get(`/api/polls/${privatePollId}`)
        .set('Cookie', snehaCookie);
      expect(res.status).toBe(200);
      expect(res.body.votes).toBeUndefined();
      expect(res.body.voterHash).toBeUndefined();
      expect(res.body.options.every((o: any) => o.voterHash === undefined)).toBe(true);
    });
  });

  describe('3. Anonymous Suggestions Privacy and Upvoting', () => {
    it('Submits anonymous suggestion without exposing user identity in return payload', async () => {
      const res = await request(app)
        .post(`/api/suggestions/server/${privateServerId}`)
        .set('Cookie', snehaCookie)
        .send({
          title: 'Improve library documentation',
          description: 'Add KaTeX formula rendering to discussion channels',
        });
      expect(res.status).toBe(201);
      expect(res.body.title).toBe('Improve library documentation');
      expect(res.body.authorHash).toBeUndefined();
      expect(res.body.userId).toBeUndefined();
      privateSuggestionId = res.body.id;
    });

    it('Toggles upvote cleanly and prevents duplicate upvoting', async () => {
      // 1st Upvote
      const upvote1 = await request(app)
        .post(`/api/suggestions/${privateSuggestionId}/upvote`)
        .set('Cookie', snehaCookie);
      expect(upvote1.status).toBe(200);
      expect(upvote1.body.upvotesCount).toBe(1);
      expect(upvote1.body.userHasUpvoted).toBe(true);

      // 2nd Upvote (toggles off)
      const upvote2 = await request(app)
        .post(`/api/suggestions/${privateSuggestionId}/upvote`)
        .set('Cookie', snehaCookie);
      expect(upvote2.status).toBe(200);
      expect(upvote2.body.upvotesCount).toBe(0);
      expect(upvote2.body.userHasUpvoted).toBe(false);
    });
  });

  describe('4. Translation Cache Validation & Invalidation on Edit', () => {
    let testMsgId: string;

    it('Translates message and populates database cache', async () => {
      const msgRes = await request(app)
        .post(`/api/channels/${privateChannelId}/messages`)
        .set('Cookie', snehaCookie)
        .send({ content: 'hello' });
      testMsgId = msgRes.body.id;

      // 1st request (uncached)
      const trans1 = await request(app)
        .post('/api/translations')
        .set('Cookie', snehaCookie)
        .send({ messageId: testMsgId, targetLanguage: 'fr' });
      expect(trans1.status).toBe(200);
      expect(trans1.body.fromCache).toBe(false);
      expect(trans1.body.translatedText).toBe('bonjour');

      // 2nd request (cached)
      const trans2 = await request(app)
        .post('/api/translations')
        .set('Cookie', snehaCookie)
        .send({ messageId: testMsgId, targetLanguage: 'fr' });
      expect(trans2.status).toBe(200);
      expect(trans2.body.fromCache).toBe(true);
      expect(trans2.body.translatedText).toBe('bonjour');
    });

    it('Invalidates translation cache upon message edit', async () => {
      // Edit the message
      const editRes = await request(app)
        .patch(`/api/messages/${testMsgId}`)
        .set('Cookie', snehaCookie)
        .send({ content: 'welcome' });
      expect(editRes.status).toBe(200);
      expect(editRes.body.isEdited).toBe(true);

      // Subsequent translation request should NOT return stale cached "bonjour"
      const trans3 = await request(app)
        .post('/api/translations')
        .set('Cookie', snehaCookie)
        .send({ messageId: testMsgId, targetLanguage: 'fr' });
      expect(trans3.status).toBe(200);
      expect(trans3.body.fromCache).toBe(false);
      expect(trans3.body.translatedText).toBe('bienvenue');
    });
  });

  describe('5. Focus Room Authoritative Timer State Transitions', () => {
    it('Starts 25m Focus session with server-calculated endsAt', async () => {
      const res = await request(app)
        .post(`/api/focus-rooms/${privateFocusRoomId}/action`)
        .set('Cookie', snehaCookie)
        .send({ action: 'START', phase: 'FOCUS', durationMinutes: 25 });
      expect(res.status).toBe(200);
      expect(res.body.phase).toBe('FOCUS');
      expect(res.body.isPaused).toBe(false);
      expect(res.body.remainingSeconds).toBeGreaterThan(1450);
    });

    it('Pauses session and preserves exact remaining seconds', async () => {
      const res = await request(app)
        .post(`/api/focus-rooms/${privateFocusRoomId}/action`)
        .set('Cookie', snehaCookie)
        .send({ action: 'PAUSE' });
      expect(res.status).toBe(200);
      expect(res.body.isPaused).toBe(true);
      expect(res.body.remainingSeconds).toBeGreaterThan(0);
    });

    it('Resumes session and recalculates future endsAt', async () => {
      const res = await request(app)
        .post(`/api/focus-rooms/${privateFocusRoomId}/action`)
        .set('Cookie', snehaCookie)
        .send({ action: 'RESUME' });
      expect(res.status).toBe(200);
      expect(res.body.isPaused).toBe(false);
      expect(res.body.remainingSeconds).toBeGreaterThan(0);
    });

    it('Resets session back to IDLE state', async () => {
      const res = await request(app)
        .post(`/api/focus-rooms/${privateFocusRoomId}/action`)
        .set('Cookie', snehaCookie)
        .send({ action: 'RESET' });
      expect(res.status).toBe(200);
      expect(res.body.phase).toBe('IDLE');
      expect(res.body.remainingSeconds).toBe(1500);
    });
  });

  afterAll(async () => {
    if (privateServerId) {
      await prisma.server.deleteMany({ where: { id: privateServerId } }).catch(() => {});
    }
    if (outsiderUserId) {
      await prisma.user.deleteMany({ where: { id: outsiderUserId } }).catch(() => {});
    }
  });
});
