import { describe, it, expect } from 'vitest';
import { DEMO_DICTIONARY, TranslationService } from '../src/modules/translation/translation.service';
import { prisma } from '../src/database/prisma';

describe('TranslationService - Academic Demonstration & Verification', () => {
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

  it('translates authorized messages and handles cache hits/misses without fabricating prefixes', async () => {
    // Find an existing message in the database sent by sneha or jordan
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

    // Temporarily update message content to a known dictionary term
    const origContent = message.content;
    await prisma.message.update({
      where: { id: message.id },
      data: { content: 'hello' },
    });

    // Clear any prior cache for this message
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

      // 3. Test unsupported phrase: does NOT prepend fake prefix labels
      await prisma.message.update({
        where: { id: message.id },
        data: { content: 'arbitrary unknown academic sentence without dictionary entry' },
      });
      // Clear cache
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
    } finally {
      // Restore original message content
      await prisma.message.update({
        where: { id: message.id },
        data: { content: origContent },
      });
      await prisma.messageTranslationCache.deleteMany({
        where: { messageId: message.id },
      });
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
