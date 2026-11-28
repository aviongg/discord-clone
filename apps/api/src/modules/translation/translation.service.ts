import { prisma } from '../../database/prisma';
import { config } from '../../config';
import { TranslationResult, TranslateMessageInput } from '@discord-clone/shared';

// Academic demonstration bidirectional dictionary
export const DEMO_DICTIONARY: Record<string, Record<string, string>> = {
  ur: {
    'hello': 'ہیلو',
    'welcome': 'خوش آمدید',
    'how are you': 'آپ کیسے ہیں',
    'good morning': 'صبح بخیر',
    'thanks': 'شکریہ',
    'thank you': 'شکریہ',
    'yes': 'جی ہاں',
    'no': 'نہیں',
    'did anyone finish the database part?': 'کیا کسی نے ڈیٹا بیس کا حصہ مکمل کیا؟',
    'what error': 'کیا خرابی ہے؟',
    'what error?': 'کیا خرابی ہے؟',
    'check the migration history first': 'پہلے مائیگریشن ہسٹری چیک کریں',
    'niceee': 'بہت خوب',
    'great job': 'شاندار کام',
    'what are you working on?': 'آپ کس چیز پر کام کر رہے ہیں؟',
    'see you tomorrow': 'کل ملیں گے',
  },
  ar: {
    'hello': 'مرحبا',
    'welcome': 'أهلاً وسهلاً',
    'how are you': 'كيف حالك',
    'good morning': 'صباح الخير',
    'thanks': 'شكراً',
    'yes': 'نعم',
    'no': 'لا',
  },
  fr: {
    'hello': 'bonjour',
    'welcome': 'bienvenue',
    'how are you': 'comment allez-vous',
    'good morning': 'bonjour',
    'thanks': 'merci',
    'yes': 'oui',
    'no': 'non',
  },
  es: {
    'hello': 'hola',
    'welcome': 'bienvenido',
    'how are you': 'cómo estás',
    'good morning': 'buenos días',
    'thanks': 'gracias',
    'yes': 'sí',
    'no': 'no',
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
    'bonjour': 'hello',
    'hola': 'hello',
    'merci': 'thanks',
    'gracias': 'thanks',
  },
};

export class TranslationService {
  /**
   * Translates a message verifying authorization, checking database cache,
   * querying Google Cloud Translation (if configured), or using a local dictionary.
   * If a term is unsupported by the local dictionary, returns an honest unsupported
   * result without fabricating translations with fake language labels.
   */
  static async translateMessage(data: TranslateMessageInput, userId: string): Promise<TranslationResult> {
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
      throw new Error('Message not found');
    }

    // Verify channel object-level authorization
    if (message.channelId && (!message.channel || message.channel.server.members.length === 0)) {
      throw new Error('Access denied to channel message');
    }

    // Verify direct conversation object-level authorization
    if (message.directConversationId && (!message.directConversation || message.directConversation.participants.length === 0)) {
      throw new Error('Access denied to direct message');
    }

    // Check database translation cache first
    const cached = await prisma.messageTranslationCache.findUnique({
      where: {
        messageId_targetLanguage: {
          messageId: data.messageId,
          targetLanguage: data.targetLanguage,
        },
      },
    });

    if (cached) {
      return {
        messageId: cached.messageId,
        originalText: cached.originalText,
        translatedText: cached.translatedText,
        sourceLanguage: cached.sourceLanguage,
        targetLanguage: cached.targetLanguage,
        provider: cached.provider,
        fromCache: true,
      };
    }

    let translatedText = '';
    let provider = 'google-cloud-translation';
    let isDemoFallback = false;
    let unsupported = false;

    // 1. Google Cloud Translation API (if configured)
    if (config.googleTranslationApiKey) {
      try {
        const response = await fetch(
          `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(config.googleTranslationApiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              q: message.content,
              target: data.targetLanguage,
            }),
          }
        );

        if (response.ok) {
          const resData = (await response.json()) as any;
          translatedText = resData?.data?.translations?.[0]?.translatedText || '';
        } else {
          console.warn(`Google Cloud Translation API error status: ${response.status}`);
        }
      } catch (err) {
        console.warn('Google Cloud Translation call failed:', err);
      }
    }

    // 2. Deterministic Local Demonstration Dictionary Fallback
    if (!translatedText) {
      provider = 'local-dictionary';
      isDemoFallback = true;
      const cleanInput = message.content.toLowerCase().trim();
      const langDict = DEMO_DICTIONARY[data.targetLanguage] || {};

      if (langDict[cleanInput]) {
        translatedText = langDict[cleanInput];
      } else {
        // Honest reporting: Do NOT fabricate translation with fake prefix labels
        translatedText = message.content;
        unsupported = true;
      }
    }

    // Cache the translation result to optimize subsequent lookups
    await prisma.messageTranslationCache.upsert({
      where: {
        messageId_targetLanguage: {
          messageId: data.messageId,
          targetLanguage: data.targetLanguage,
        },
      },
      create: {
        messageId: data.messageId,
        sourceLanguage: 'auto',
        targetLanguage: data.targetLanguage,
        originalText: message.content,
        translatedText,
        provider,
      },
      update: {
        originalText: message.content,
        translatedText,
        provider,
      },
    }).catch(() => {});

    return {
      messageId: message.id,
      originalText: message.content,
      translatedText,
      sourceLanguage: 'auto',
      targetLanguage: data.targetLanguage,
      provider,
      fromCache: false,
      isDemoFallback,
      unsupported,
    };
  }
}
