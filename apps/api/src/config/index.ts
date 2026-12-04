import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres@localhost:5434/discord_clone?schema=public',
  sessionSecret: process.env.SESSION_SECRET || 'discord-clone-dev-secret-key-12345',
  cookieName: 'discord_session',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  googleTranslationApiKey: process.env.GOOGLE_TRANSLATION_API_KEY || '',
  myMemoryEmail: process.env.MYMEMORY_EMAIL || '',
  translationDisablePublicApi: process.env.TRANSLATION_DISABLE_PUBLIC_API === 'true',
};
