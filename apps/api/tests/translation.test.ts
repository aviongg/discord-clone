import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { DEMO_DICTIONARY, TranslationService } from '../src/modules/translation/translation.service';
import { prisma } from '../src/database/prisma';

const app = createApp();

describe('TranslationService - Legitimate Translation, Caching & Error Handling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('correctly translates common English terms to Urdu via demonstration dictionary', () => {
    expect(DEMO_DICTIONARY.ur['hello']).toBe('ہیلو');
    expect(DEMO_DICTIONARY.ur['thanks']).toBe('شکریہ');
    expect(DEMO_DICTIONARY.ur['how are you']).toBe('آپ کیسے ہیں');
    expect(DEMO_DICTIONARY.ur['good morning']).toBe('صبح بخیر');
  });

  it('correctly translates Urdu terms to English via demonstration dictionary', () => {
    expect(DEMO_DICTIONARY.en['ہیلو']).toBe('hello');
    expect(DEMO_DICTIONARY.en['شکریہ']).toBe('thanks');
    expect(DEMO_DICTIONARY.en['خوش آمدید']).toBe('welcome');
  });

  it('detects Urdu script, Arabic script, Roman Urdu, and English accurately', () => {
    expect(TranslationService.detectSourceLanguage('ہیلو آپ کیسے ہیں؟', 'en')).toBe('ur');
    expect(TranslationService.detectSourceLanguage('مرحبا كيف حالك', 'en')).toBe('ar');
    expect(TranslationService.detectSourceLanguage('yaar kal uni aa rahi ho?', 'en')).toBe('ur');
    expect(TranslationService.detectSourceLanguage('Good luck on the database lab', 'ur')).toBe('en');
  });

  it('rejects unsupported target languages at both service and API levels', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      emailOrUsername: 'sneha',
      password: 'demo1234',
    });
    const cookie = loginRes.headers['set-cookie'][0];

    const message = await prisma.message.findFirst({
      where: { channelId: { not: null } },
      include: { channel: { include: { server: { include: { members: true } } } } },
    });
    if (!message || !message.channel) return;

    const memberUserId = message.channel.server.members[0].userId;

    await expect(
      TranslationService.translateMessage(
        { messageId: message.id, targetLanguage: 'zz' as any },
        memberUserId
      )
    ).rejects.toThrow(/Unsupported target language/i);

    const apiRes = await request(app)
      .post('/api/translations')
      .set('Cookie', cookie)
      .send({ messageId: message.id, targetLanguage: 'zz' });
    expect(apiRes.status).toBe(400);
  });

  it('translates authorized messages and handles cache hits/misses without fabricating prefixes', async () => {
    const message = await prisma.message.findFirst({
      where: { channelId: { not: null } },
      include: {
        channel: {
          include: {
            server: {
              include: { members: true },
            },
          },
        },
      },
    });

    if (!message || !message.channel) {
      console.warn('Skipping message translation integration test (no messages in DB)');
      return;
    }

    const memberUserId = message.channel.server.members[0].userId;
    const origContent = message.content;

    await prisma.message.update({
      where: { id: message.id },
      data: { content: 'hello' },
    });
    await prisma.messageTranslationCache.deleteMany({
      where: { messageId: message.id },
    });

    try {
      // 1. Initial translation (Cache Miss)
      const res1 = await TranslationService.translateMessage(
        { messageId: message.id, targetLanguage: 'ur' },
        memberUserId
      );
      expect(res1.translatedText).toBe('ہیلو');
      expect(res1.fromCache).toBe(false);
      expect(res1.isDemoFallback).toBe(true);
      expect(res1.unsupported).toBe(false);

      // 2. Second translation (Cache Hit)
      const res2 = await TranslationService.translateMessage(
        { messageId: message.id, targetLanguage: 'ur' },
        memberUserId
      );
      expect(res2.translatedText).toBe('ہیلو');
      expect(res2.fromCache).toBe(true);

      // 3. Stale cache invalidation when message content changes directly in DB
      await prisma.message.update({
        where: { id: message.id },
        data: { content: 'welcome' },
      });
      const resChanged = await TranslationService.translateMessage(
        { messageId: message.id, targetLanguage: 'ur' },
        memberUserId
      );
      expect(resChanged.fromCache).toBe(false);
      expect(resChanged.translatedText).toBe('خوش آمدید');

      // 4. Test unsupported phrase: does NOT prepend fake prefix labels and does NOT pollute cache
      await prisma.message.update({
        where: { id: message.id },
        data: { content: 'arbitrary unknown academic sentence without dictionary entry' },
      });
      await prisma.messageTranslationCache.deleteMany({
        where: { messageId: message.id },
      });

      const resUnsupported = await TranslationService.translateMessage(
        { messageId: message.id, targetLanguage: 'ur' },
        memberUserId
      );
      expect(resUnsupported.unsupported).toBe(true);
      expect(resUnsupported.translatedText).toBe('arbitrary unknown academic sentence without dictionary entry');
      expect(resUnsupported.translatedText).not.toContain('[ترجمہ: اردو]');

      const cachedAfterUnsupported = await prisma.messageTranslationCache.findUnique({
        where: { messageId_targetLanguage: { messageId: message.id, targetLanguage: 'ur' } },
      });
      expect(cachedAfterUnsupported).toBeNull();
    } finally {
      await prisma.message.update({
        where: { id: message.id },
        data: { content: origContent },
      });
      await prisma.messageTranslationCache.deleteMany({
        where: { messageId: message.id },
      });
    }
  });

  it('uses external provider (Google Cloud Translation / MyMemory) cleanly and caches real results', async () => {
    const message = await prisma.message.findFirst({
      where: { channelId: { not: null } },
      include: { channel: { include: { server: { include: { members: true } } } } },
    });
    if (!message || !message.channel) return;

    const memberUserId = message.channel.server.members[0].userId;
    await prisma.messageTranslationCache.deleteMany({ where: { messageId: message.id } });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          translations: [
            {
              translatedText: 'آج کلاس میں کیا پڑھایا گیا؟',
              detectedSourceLanguage: 'en',
            },
          ],
        },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    try {
      const res = await TranslationService.translateMessage(
        { messageId: message.id, targetLanguage: 'ur' },
        memberUserId,
        { googleApiKey: 'test-valid-key' }
      );
      expect(fetchMock).toHaveBeenCalledOnce();
      expect(res.provider).toBe('google-cloud-translation');
      expect(res.sourceLanguage).toBe('en');
      expect(res.translatedText).toBe('آج کلاس میں کیا پڑھایا گیا؟');
      expect(res.fromCache).toBe(false);
      expect(res.unsupported).toBe(false);

      const resCached = await TranslationService.translateMessage(
        { messageId: message.id, targetLanguage: 'ur' },
        memberUserId,
        { googleApiKey: 'test-valid-key' }
      );
      expect(resCached.fromCache).toBe(true);
      expect(fetchMock).toHaveBeenCalledOnce();
    } finally {
      await prisma.messageTranslationCache.deleteMany({ where: { messageId: message.id } });
    }
  });

  it('rejects invalid translation provider credentials explicitly instead of faking output', async () => {
    const message = await prisma.message.findFirst({
      where: { channelId: { not: null } },
      include: { channel: { include: { server: { include: { members: true } } } } },
    });
    if (!message || !message.channel) return;

    const memberUserId = message.channel.server.members[0].userId;
    await prisma.messageTranslationCache.deleteMany({ where: { messageId: message.id } });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        text: async () => 'API key not valid',
      })
    );

    await expect(
      TranslationService.translateMessage(
        { messageId: message.id, targetLanguage: 'ur' },
        memberUserId,
        { googleApiKey: 'invalid-key-123' }
      )
    ).rejects.toThrow(/rejected API credentials/i);
  });

  it('handles external provider network failure honestly with providerUnavailable state', async () => {
    const message = await prisma.message.findFirst({
      where: { channelId: { not: null } },
      include: { channel: { include: { server: { include: { members: true } } } } },
    });
    if (!message || !message.channel) return;

    const memberUserId = message.channel.server.members[0].userId;
    const origContent = message.content;

    await prisma.message.update({
      where: { id: message.id },
      data: { content: 'Network resilience test sentence with no local dictionary entry' },
    });
    await prisma.messageTranslationCache.deleteMany({ where: { messageId: message.id } });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ETIMEDOUT')));

    try {
      // With explicit Google key failing -> throws 503 provider error
      await expect(
        TranslationService.translateMessage(
          { messageId: message.id, targetLanguage: 'ur' },
          memberUserId,
          { googleApiKey: 'key-with-network-outage' }
        )
      ).rejects.toThrow(/connection failed/i);

      // With public MyMemory provider unreachable -> returns honest providerUnavailable state
      const resPublicFail = await TranslationService.translateMessage(
        { messageId: message.id, targetLanguage: 'ur' },
        memberUserId,
        { allowPublicProvider: true }
      );
      expect(resPublicFail.unsupported).toBe(true);
      expect(resPublicFail.providerUnavailable).toBe(true);
      expect(resPublicFail.error).toMatch(/unreachable/i);
    } finally {
      await prisma.message.update({
        where: { id: message.id },
        data: { content: origContent },
      });
      await prisma.messageTranslationCache.deleteMany({ where: { messageId: message.id } });
    }
  });

  it('supports manual sourceLanguage override, English-to-Arabic, Urdu-to-English, and HTTP 429 rate-limit handling', async () => {
    const message = await prisma.message.findFirst({
      where: { channelId: { not: null } },
      include: { channel: { include: { server: { include: { members: true } } } } },
    });
    if (!message || !message.channel) return;

    const memberUserId = message.channel.server.members[0].userId;
    const origContent = message.content;
    await prisma.messageTranslationCache.deleteMany({ where: { messageId: message.id } });

    try {
      // 1. Mixed English + Roman Urdu triggers Roman Urdu hint -> 'ur', manual override forces 'en'
      await prisma.message.update({
        where: { id: message.id },
        data: { content: 'yaar kal lab mein submit karna hai?' },
      });

      expect(TranslationService.detectSourceLanguage('yaar kal lab mein submit karna hai?', 'en')).toBe('ur');

      const fetchMock = vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({
            responseStatus: 200,
            responseData: { translatedText: 'Friend, do we have to submit in the lab tomorrow?' },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({
            data: { translations: [{ translatedText: 'مرحبا بالطلاب' }] },
          }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 429,
          text: async () => 'Rate Limit Exceeded',
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 429,
        });

      vi.stubGlobal('fetch', fetchMock);

      // Roman Urdu -> English via public MyMemory mock
      const resUrEn = await TranslationService.translateMessage(
        { messageId: message.id, targetLanguage: 'en', sourceLanguage: 'ur' },
        memberUserId,
        { allowPublicProvider: true }
      );
      expect(resUrEn.sourceLanguage).toBe('ur');
      expect(resUrEn.translatedText).toContain('submit in the lab');
      expect(resUrEn.provider).toBe('mymemory');

      // Manual source override ('en' -> 'ar') invalidates differing-source cache and passes explicit source
      await prisma.message.update({
        where: { id: message.id },
        data: { content: 'Welcome students to TUF Study Hub' },
      });
      const resEnAr = await TranslationService.translateMessage(
        { messageId: message.id, targetLanguage: 'ar', sourceLanguage: 'en' },
        memberUserId,
        { googleApiKey: 'valid-key-ar' }
      );
      expect(resEnAr.targetLanguage).toBe('ar');
      expect(resEnAr.translatedText).toBe('مرحبا بالطلاب');

      // HTTP 429 rate-limit on Google Cloud -> throws 429 cleanly
      await prisma.message.update({
        where: { id: message.id },
        data: { content: 'Rate limited sentence test case' },
      });
      await expect(
        TranslationService.translateMessage(
          { messageId: message.id, targetLanguage: 'ur' },
          memberUserId,
          { googleApiKey: 'rate-limited-key' }
        )
      ).rejects.toThrow(/rate limit/i);

      // HTTP 429 rate-limit on MyMemory -> honest rateLimited response and NO cache write
      await prisma.messageTranslationCache.deleteMany({ where: { messageId: message.id } });
      const resRateLimited = await TranslationService.translateMessage(
        { messageId: message.id, targetLanguage: 'ur' },
        memberUserId,
        { allowPublicProvider: true }
      );
      expect(resRateLimited.rateLimited).toBe(true);
      expect(resRateLimited.unsupported).toBe(true);
      expect(resRateLimited.error).toMatch(/rate limit/i);

      const cacheAfterRateLimit = await prisma.messageTranslationCache.findUnique({
        where: { messageId_targetLanguage: { messageId: message.id, targetLanguage: 'ur' } },
      });
      expect(cacheAfterRateLimit).toBeNull();
    } finally {
      await prisma.message.update({
        where: { id: message.id },
        data: { content: origContent },
      });
      await prisma.messageTranslationCache.deleteMany({ where: { messageId: message.id } });
    }
  });

  it('rejects translation attempts from unauthorized users', async () => {
    const message = await prisma.message.findFirst({
      where: { channelId: { not: null } },
    });

    if (!message) return;

    const fakeUserId = '00000000-0000-0000-0000-000000000000';

    await expect(
      TranslationService.translateMessage(
        { messageId: message.id, targetLanguage: 'ur' },
        fakeUserId
      )
    ).rejects.toThrow('Access denied');
  });
});
