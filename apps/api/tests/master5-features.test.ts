import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/database/prisma';

const app = createApp();

describe('Master Prompt 5 Feature Gates: Voice, Attachments, Notifications & Search', () => {
  let snehaCookie: string;
  let outsiderCookie: string;
  let outsiderUserId: string;
  let testServerId: string;
  let textChannelId: string;
  let voiceChannelId: string;
  let uploadedAttachmentId: string;
  let testMessageWithAttachmentId: string;

  beforeAll(async () => {
    // 1. Log in Sneha
    const snehaRes = await request(app).post('/api/auth/login').send({
      emailOrUsername: 'sneha',
      password: 'demo1234',
    });
    expect(snehaRes.status).toBe(200);
    snehaCookie = snehaRes.headers['set-cookie'][0];

    // 2. Register/Login Outsider
    const outsiderUsername = `outsider_m5_${Date.now()}`;
    const outsiderRes = await request(app).post('/api/auth/register').send({
      username: outsiderUsername,
      email: `${outsiderUsername}@test.local`,
      displayName: 'Untrusted Attacker',
      password: 'password123',
    });
    expect(outsiderRes.status).toBe(201);
    outsiderCookie = outsiderRes.headers['set-cookie'][0];
    outsiderUserId = outsiderRes.body.user.id;

    // 3. Sneha creates a test server
    const serverRes = await request(app)
      .post('/api/servers')
      .set('Cookie', snehaCookie)
      .send({
        name: 'Sneha Verification Lab',
        description: 'Server for testing WebRTC voice, attachments, notifications, and search',
      });
    expect(serverRes.status).toBe(201);
    testServerId = serverRes.body.id;
    textChannelId = serverRes.body.channels[0].id;

    // 4. Sneha creates a voice channel in this server
    const vcRes = await request(app)
      .post(`/api/servers/${testServerId}/channels`)
      .set('Cookie', snehaCookie)
      .send({
        name: 'dev-voice-lounge',
        type: 'VOICE',
      });
    expect(vcRes.status).toBe(201);
    voiceChannelId = vcRes.body.id;
  });

  // ==========================================
  // 1. WebRTC Voice Channel Gates
  // ==========================================
  it('GET /api/channels/:id/voice-participants returns participants for server member', async () => {
    const res = await request(app)
      .get(`/api/channels/${voiceChannelId}/voice-participants`)
      .set('Cookie', snehaCookie);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('GET /api/channels/:id/voice-participants rejects unauthorized outsider with 403', async () => {
    const res = await request(app)
      .get(`/api/channels/${voiceChannelId}/voice-participants`)
      .set('Cookie', outsiderCookie);

    expect(res.status).toBe(403);
  });

  // ==========================================
  // 2. File & Image Attachments Gates
  // ==========================================
  it('POST /api/attachments/upload rejects upload without file', async () => {
    const res = await request(app)
      .post('/api/attachments/upload')
      .set('Cookie', snehaCookie);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('POST /api/attachments/upload accepts valid attachment file and returns metadata', async () => {
    const fileContent = Buffer.from('console.log("Sneha Ali Discord Clone Architecture");');

    const res = await request(app)
      .post('/api/attachments/upload')
      .set('Cookie', snehaCookie)
      .attach('file', fileContent, 'architecture-spec.txt');

    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.originalName).toBe('architecture-spec.txt');
    expect(res.body.mimeType).toBe('text/plain');
    expect(res.body.url).toContain('/api/attachments/');
    uploadedAttachmentId = res.body.id;
  });

  it('POST /api/channels/:id/messages links uploaded attachment to new message', async () => {
    const res = await request(app)
      .post(`/api/channels/${textChannelId}/messages`)
      .set('Cookie', snehaCookie)
      .send({
        content: 'Please review the attached architecture specifications',
        attachmentIds: [uploadedAttachmentId],
      });

    expect(res.status).toBe(201);
    expect(res.body.attachments).toBeDefined();
    expect(res.body.attachments.length).toBe(1);
    expect(res.body.attachments[0].id).toBe(uploadedAttachmentId);
    testMessageWithAttachmentId = res.body.id;
  });

  it('GET /api/attachments/:id/download allows authorized member to download file', async () => {
    const res = await request(app)
      .get(`/api/attachments/${uploadedAttachmentId}/download`)
      .set('Cookie', snehaCookie);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.text).toContain('Sneha Ali Discord Clone Architecture');
  });

  it('GET /api/attachments/:id/download blocks unauthorized outsider with 403 Forbidden', async () => {
    const res = await request(app)
      .get(`/api/attachments/${uploadedAttachmentId}/download`)
      .set('Cookie', outsiderCookie);

    expect(res.status).toBe(403);
  });

  // ==========================================
  // 3. Notifications & Read States Gates
  // ==========================================
  it('GET /api/notifications/unreads returns user unread map', async () => {
    const res = await request(app)
      .get('/api/notifications/unreads')
      .set('Cookie', snehaCookie);

    expect(res.status).toBe(200);
    expect(res.body.channelUnreads).toBeDefined();
    expect(res.body.serverUnreads).toBeDefined();
    expect(res.body.dmUnreads).toBeDefined();
  });

  it('POST /api/notifications/mark-read updates channel read state', async () => {
    const res = await request(app)
      .post('/api/notifications/mark-read')
      .set('Cookie', snehaCookie)
      .send({ channelId: textChannelId });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  // ==========================================
  // 4. Message Search & Object-Level Security Gates
  // ==========================================
  it('GET /api/search/messages allows member to find messages with keyword highlight', async () => {
    const res = await request(app)
      .get('/api/search/messages?q=architecture')
      .set('Cookie', snehaCookie);

    expect(res.status).toBe(200);
    expect(res.body.results).toBeDefined();
    expect(res.body.results.length).toBeGreaterThan(0);
    const found = res.body.results.find((m: any) => m.id === testMessageWithAttachmentId);
    expect(found).toBeDefined();
    expect(found.content).toContain('architecture');
  });

  it('GET /api/search/messages blocks outsider from searching private server with 403', async () => {
    const res = await request(app)
      .get(`/api/search/messages?q=architecture&serverId=${testServerId}`)
      .set('Cookie', outsiderCookie);

    expect(res.status).toBe(403);
  });

  it('GET /api/search/messages outsider cannot discover private messages in global search', async () => {
    const res = await request(app)
      .get('/api/search/messages?q=architecture')
      .set('Cookie', outsiderCookie);

    expect(res.status).toBe(200);
    const found = res.body.results.find((m: any) => m.id === testMessageWithAttachmentId);
    expect(found).toBeUndefined(); // private message is completely omitted from outsider's view
  });

  afterAll(async () => {
    if (testServerId) {
      await prisma.server.deleteMany({ where: { id: testServerId } }).catch(() => {});
    }
    if (outsiderUserId) {
      await prisma.user.deleteMany({ where: { id: outsiderUserId } }).catch(() => {});
    }
  });
});
