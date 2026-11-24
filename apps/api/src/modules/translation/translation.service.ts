import { prisma } from '../../database/prisma';
import { config } from '../../config';
import { TranslationResult, TranslateMessageInput } from '@discord-clone/shared';

const DICTIONARY: Record<string, Record<string, string>> = {
  ur: {
    'hello': 'ہیلو',
    'welcome': 'خوش آمدید',
    'how are you': 'آپ کیسے ہیں',
    'good morning': 'صبح بخیر',
    'thanks': 'شکریہ',
    'yes': 'جی ہاں',
    'no': 'نہیں',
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
    'مرحبا': 'hello',
    'bonjour': 'hello',
    'hola': 'hello',
    'merci': 'thanks',
    'gracias': 'thanks',
  },
};

export class TranslationService {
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

    // Verify object-level authorization
    if (message.channelId && (!message.channel || message.channel.server.members.length === 0)) {
      throw new Error('Access denied to channel message');
    }

    if (message.directConversationId && (!message.directConversation || message.directConversation.participants.length === 0)) {
      throw new Error('Access denied to direct message');
    }

    // Check database cache first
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

    if (config.googleTranslationApiKey) {
      try {
        const response = await fetch(
          `https://translation.googleapis.com/language/translate/v2?key=${config.googleTranslationApiKey}`,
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
        }
      } catch (err) {
        console.warn('Google Cloud Translation call failed:', err);
      }
    }

    if (!translatedText) {
      provider = 'local-translation-engine';
      isDemoFallback = true;
      const lower = message.content.toLowerCase().trim();
      const langDict = DICTIONARY[data.targetLanguage] || {};
      
      if (langDict[lower]) {
        translatedText = langDict[lower];
      } else {
        const prefixes: Record<string, string> = {
          ur: '[ترجمہ: اردو] ',
          ar: '[ترجمة: العربية] ',
          fr: '[Traduit: Français] ',
          es: '[Traducido: Español] ',
          en: '[Translated: English] ',
        };
        translatedText = `${prefixes[data.targetLanguage] || `[${data.targetLanguage}] `}${message.content}`;
      }
    }

    // Cache the translation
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
    });

    return {
      messageId: message.id,
      originalText: message.content,
      translatedText,
      sourceLanguage: 'auto',
      targetLanguage: data.targetLanguage,
      provider,
      fromCache: false,
      isDemoFallback,
    };
  }
}
