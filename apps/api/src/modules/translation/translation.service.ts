import { prisma } from '../../database/prisma';
import { config } from '../../config';
import {
  TranslationResult,
  TranslateMessageInput,
  SUPPORTED_LANGUAGES,
} from '@discord-clone/shared';

const SUPPORTED_CODES = new Set<string>(SUPPORTED_LANGUAGES.map(l => l.code));

const ROMAN_URDU_HINT_RE =
  /\b(yaar|yar|kal|haan|han|nahi|nhi|kyun|kaisa|kaisi|karna|chahiye|hai|hain|mein|main|hoon|tum|aap|matlab|batao|theek|acha|achha|salam|assalam|walaikum|shukriya|baje|raha|rahi|karo|bhai|behen|bohot|bahut|zaroor|abhi|kuch|scene|kar lete|aa rahi|aa rahe|inshallah|mashallah|alhamdulillah|bhej|dekh|chalta|lagta|rakhna|hoga|hogi|hogay|pakka|yaad|waise|wese|subah|shaam|raat|khana)\b/i;

// Academic demonstration bidirectional dictionary (kept for deterministic offline & test support)
export const DEMO_DICTIONARY: Record<string, Record<string, string>> = {
  ur: {
    hello: 'ہیلو',
    welcome: 'خوش آمدید',
    'how are you': 'آپ کیسے ہیں',
    'good morning': 'صبح بخیر',
    thanks: 'شکریہ',
    'thank you': 'شکریہ',
    yes: 'جی ہاں',
    no: 'نہیں',
    'did anyone finish the database part?': 'کیا کسی نے ڈیٹا بیس کا حصہ مکمل کیا؟',
    'what error': 'کیا خرابی ہے؟',
    'what error?': 'کیا خرابی ہے؟',
    'check the migration history first': 'پہلے مائیگریشن ہسٹری چیک کریں',
    niceee: 'بہت خوب',
    'great job': 'شاندار کام',
    'what are you working on?': 'آپ کس چیز پر کام کر رہے ہیں؟',
    'see you tomorrow': 'کل ملیں گے',
  },
  ar: {
    hello: 'مرحبا',
    welcome: 'أهلاً وسهلاً',
    'how are you': 'كيف حالك',
    'good morning': 'صباح الخير',
    thanks: 'شكراً',
    yes: 'نعم',
    no: 'لا',
  },
  fr: {
    hello: 'bonjour',
    welcome: 'bienvenue',
    'how are you': 'comment allez-vous',
    'good morning': 'bonjour',
    thanks: 'merci',
    yes: 'oui',
    no: 'non',
  },
  es: {
    hello: 'hola',
    welcome: 'bienvenido',
    'how are you': 'cómo estás',
    'good morning': 'buenos días',
    thanks: 'gracias',
    yes: 'sí',
    no: 'no',
  },
  en: {
    'ہیلو': 'hello',
    'خوش آمدید': 'welcome',
    'آپ کیسے ہیں': 'how are you',
    'صبح بخیر': 'good morning',
    'شکریہ': 'thanks',
    'جی ہاں': 'yes',
    'نہیں': 'no',
    'کیا خرابی ہے؟': 'what error?',
    'بہت خوب': 'niceee / great',
    'مرحبا': 'hello',
    bonjour: 'hello',
    hola: 'hello',
    merci: 'thanks',
    gracias: 'thanks',
  },
};

export interface TranslateOptions {
  /** Override Google Translation API key for testing */
  googleApiKey?: string;
  /** Allow calling public MyMemory API even in Vitest when explicitly enabled/mocked */
  allowPublicProvider?: boolean;
}

export class TranslationService {
  /**
   * Heuristically detects the source language of a message (Urdu, Arabic, French, Spanish, or English).
   */
  static detectSourceLanguage(text: string, targetLanguage?: string): string {
    // Urdu-specific Arabic script characters (ٹ ڈ ڑ ں ے ہ ھ گ چ پ ژ ک ی)
    if (/[\u0679\u0688\u0691\u06BA\u06BE\u06C1\u06D2\u06AF\u0686\u067E\u0698\u06A9\u06CC]/.test(text)) {
      return 'ur';
    }
    // General Arabic script
    if (/[\u0600-\u06FF]/.test(text)) {
      return 'ar';
    }
    // Roman Urdu when translating to non-Urdu languages
    if (targetLanguage && targetLanguage !== 'ur' && ROMAN_URDU_HINT_RE.test(text)) {
      return 'ur';
    }
    if (/[ñ¿¡]/.test(text)) {
      return 'es';
    }
    if (/[çœàâùûîï]/i.test(text)) {
      return 'fr';
    }
    return 'en';
  }

  /**
   * Translates a message verifying authorization, validating language & cache freshness,
   * querying Google Cloud Translation API v2 (when configured) or MyMemory REST API,
   * and caching genuine translations in PostgreSQL.
   */
  static async translateMessage(
    data: TranslateMessageInput,
    userId: string,
    options: TranslateOptions = {}
  ): Promise<TranslationResult> {
    if (!SUPPORTED_CODES.has(data.targetLanguage)) {
      const err = new Error(`Unsupported target language: ${data.targetLanguage}`);
      (err as any).statusCode = 400;
      throw err;
    }

    const message = await prisma.message.findUnique({
      where: { id: data.messageId },
      include: {
        channel: {
          include: {
            server: {
              include: { members: { where: { userId } } },
            },
          },
        },
        directConversation: {
          include: {
            participants: { where: { userId } },
          },
        },
      },
    });

    if (!message) {
      const err = new Error('Message not found');
      (err as any).statusCode = 404;
      throw err;
    }

    if (message.channelId && (!message.channel || message.channel.server.members.length === 0)) {
      const err = new Error('Access denied to channel message');
      (err as any).statusCode = 403;
      throw err;
    }

    if (
      message.directConversationId &&
      (!message.directConversation || message.directConversation.participants.length === 0)
    ) {
      const err = new Error('Access denied to direct message');
      (err as any).statusCode = 403;
      throw err;
    }

    const manualSource =
      data.sourceLanguage && data.sourceLanguage !== 'auto' ? data.sourceLanguage : null;

    // Check database translation cache and verify originalText & manual source match
    const cached = await prisma.messageTranslationCache.findUnique({
      where: {
        messageId_targetLanguage: {
          messageId: data.messageId,
          targetLanguage: data.targetLanguage,
        },
      },
    });

    if (cached) {
      const isStale = cached.originalText !== message.content;
      const isDifferentManualSource = manualSource !== null && cached.sourceLanguage !== manualSource;
      const isPollutedFallback =
        cached.provider === 'local-dictionary' &&
        cached.translatedText === cached.originalText &&
        !DEMO_DICTIONARY[data.targetLanguage]?.[message.content.toLowerCase().trim()];

      if (!isStale && !isDifferentManualSource && !isPollutedFallback) {
        return {
          messageId: cached.messageId,
          originalText: cached.originalText,
          translatedText: cached.translatedText,
          sourceLanguage: cached.sourceLanguage,
          targetLanguage: cached.targetLanguage,
          provider: cached.provider,
          fromCache: true,
          isDemoFallback: cached.provider === 'local-dictionary',
          unsupported: false,
          manualSource: Boolean(manualSource),
        };
      }

      // Invalidate stale, overridden-source, or polluted cache entry
      await prisma.messageTranslationCache
        .delete({ where: { id: cached.id } })
        .catch(() => {});
    }

    const googleKey =
      options.googleApiKey !== undefined ? options.googleApiKey : config.googleTranslationApiKey;

    let translatedText = '';
    let sourceLanguage = manualSource || this.detectSourceLanguage(message.content, data.targetLanguage);
    let provider = 'google-cloud-translation';
    let isDemoFallback = false;
    let unsupported = false;
    let providerUnavailable = false;
    let rateLimited = false;
    let isSameLanguage = false;
    let errorMsg: string | undefined;

    // 1. Google Cloud Translation API v2 (when API key is configured)
    if (googleKey) {
      let response: Response;
      try {
        response = await fetch(
          `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(googleKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              q: message.content,
              target: data.targetLanguage,
              ...(manualSource ? { source: manualSource } : {}),
              format: 'text',
            }),
            signal: AbortSignal.timeout(10000),
          }
        );
      } catch (err: any) {
        const providerErr = new Error(
          `Translation provider connection failed: ${err?.message || 'network error'}`
        );
        (providerErr as any).statusCode = 503;
        throw providerErr;
      }

      if (response.status === 400 || response.status === 401 || response.status === 403) {
        const body = await response.text().catch(() => '');
        const authErr = new Error(
          `Translation provider rejected API credentials (HTTP ${response.status})${body ? `: ${body.slice(0, 120)}` : ''}`
        );
        (authErr as any).statusCode = 502;
        throw authErr;
      }

      if (response.status === 429) {
        const rateErr = new Error(
          'Google Cloud Translation rate limit reached (HTTP 429). Please retry shortly.'
        );
        (rateErr as any).statusCode = 429;
        throw rateErr;
      }

      if (!response.ok) {
        const providerErr = new Error(
          `Google Cloud Translation provider failed with HTTP ${response.status}`
        );
        (providerErr as any).statusCode = 503;
        throw providerErr;
      }

      const resData = (await response.json()) as any;
      const item = resData?.data?.translations?.[0];
      translatedText = item?.translatedText || '';
      if (!manualSource && item?.detectedSourceLanguage) {
        sourceLanguage = item.detectedSourceLanguage;
      }
      if (!translatedText) {
        const providerErr = new Error('Google Cloud Translation returned an empty response');
        (providerErr as any).statusCode = 502;
        throw providerErr;
      }
      provider = 'google-cloud-translation';
    } else {
      // 2. Legitimate public translation provider (MyMemory) when no paid key is set
      const isVitest = process.env.VITEST === 'true';
      const canCallPublicApi =
        (!isVitest || options.allowPublicProvider === true) && !config.translationDisablePublicApi;

      if (canCallPublicApi) {
        if (sourceLanguage === data.targetLanguage) {
          translatedText = message.content;
          provider = 'identity';
          isSameLanguage = true;
        } else {
          try {
            const url = new URL('https://api.mymemory.translated.net/get');
            url.searchParams.set('q', message.content.slice(0, 500));
            url.searchParams.set('langpair', `${sourceLanguage}|${data.targetLanguage}`);
            if (config.myMemoryEmail) {
              url.searchParams.set('de', config.myMemoryEmail);
            }

            const response = await fetch(url.toString(), {
              method: 'GET',
              signal: AbortSignal.timeout(8000),
            });

            if (response.status === 429) {
              rateLimited = true;
              providerUnavailable = true;
              errorMsg = 'Public translation rate limit reached (HTTP 429). Please retry later.';
            } else if (response.ok) {
              const resData = (await response.json()) as any;
              const candidate = resData?.responseData?.translatedText;
              if (resData?.responseStatus === 429) {
                rateLimited = true;
                providerUnavailable = true;
                errorMsg =
                  resData?.responseDetails ||
                  'Public translation quota/rate limit reached (429). Please retry later.';
              } else if (
                resData?.responseStatus === 200 &&
                typeof candidate === 'string' &&
                candidate.trim().length > 0 &&
                !candidate.startsWith('MYMEMORY WARNING:')
              ) {
                translatedText = candidate.trim();
                provider = 'mymemory';
              } else {
                providerUnavailable = true;
                errorMsg =
                  resData?.responseDetails ||
                  'Public translation provider returned no usable translation.';
              }
            } else {
              providerUnavailable = true;
              errorMsg = `Translation provider returned HTTP ${response.status}`;
            }
          } catch (err: any) {
            providerUnavailable = true;
            errorMsg = `Translation service unreachable: ${err?.message || 'network error'}`;
          }
        }
      }

      // 3. Deterministic Local Dictionary (exact verified academic terms or Vitest mode)
      if (!translatedText) {
        const cleanInput = message.content.toLowerCase().trim();
        const langDict = DEMO_DICTIONARY[data.targetLanguage] || {};

        if (langDict[cleanInput]) {
          translatedText = langDict[cleanInput];
          provider = 'local-dictionary';
          isDemoFallback = true;
          providerUnavailable = false;
          rateLimited = false;
          errorMsg = undefined;
        } else {
          // Honest reporting: do NOT fabricate translations and do NOT cache unsupported/failed results
          provider = rateLimited
            ? 'mymemory-rate-limited'
            : providerUnavailable
            ? 'mymemory-unavailable'
            : 'local-dictionary';
          isDemoFallback = !providerUnavailable;
          unsupported = true;
          translatedText = message.content;
          if (!errorMsg && !isVitest) {
            providerUnavailable = true;
            errorMsg =
              'No external translation provider configured or reachable. Set GOOGLE_TRANSLATION_API_KEY in apps/api/.env.';
          }

          return {
            messageId: message.id,
            originalText: message.content,
            translatedText,
            sourceLanguage,
            targetLanguage: data.targetLanguage,
            provider,
            fromCache: false,
            isDemoFallback,
            unsupported: true,
            providerUnavailable,
            rateLimited,
            manualSource: Boolean(manualSource),
            error: errorMsg,
          };
        }
      }
    }

    // Cache only genuine / verified non-identity translations
    if (!unsupported && !isSameLanguage && translatedText) {
      await prisma.messageTranslationCache
        .upsert({
          where: {
            messageId_targetLanguage: {
              messageId: data.messageId,
              targetLanguage: data.targetLanguage,
            },
          },
          create: {
            messageId: data.messageId,
            sourceLanguage,
            targetLanguage: data.targetLanguage,
            originalText: message.content,
            translatedText,
            provider,
          },
          update: {
            sourceLanguage,
            originalText: message.content,
            translatedText,
            provider,
          },
        })
        .catch(() => {});
    }

    return {
      messageId: message.id,
      originalText: message.content,
      translatedText,
      sourceLanguage,
      targetLanguage: data.targetLanguage,
      provider,
      fromCache: false,
      isDemoFallback,
      unsupported,
      isSameLanguage,
      manualSource: Boolean(manualSource),
    };
  }
}
