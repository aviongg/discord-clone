import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { Client } = require('pg');

const ENV_PATH = path.resolve('apps/api/.env');
const API_BASE = process.env.API_URL || 'http://127.0.0.1:4000';
const DB_URL =
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5434/discord_clone?schema=public';

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const out = {};
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

async function main() {
  console.log('\n=======================================================');
  console.log('🔍 Discord Clone — Non-Destructive Demo Readiness Check');
  console.log('=======================================================\n');

  let failures = 0;
  const pass = msg => console.log(`  [PASS] ${msg}`);
  const warn = msg => console.log(`  [WARN] ${msg}`);
  const fail = msg => {
    failures++;
    console.error(`  [FAIL] ${msg}`);
  };

  // 1. Check PostgreSQL data integrity (read-only queries)
  const client = new Client({ connectionString: DB_URL });
  try {
    await client.connect();
    pass('PostgreSQL connection established on port 5434');

    const requiredUsers = ['sneha', 'hamza', 'fatima', 'bilal', 'ayesha', 'hira', 'abdullah', 'mahnoor'];
    const usersRes = await client.query(
      'SELECT username, "displayName" FROM users WHERE username = ANY($1::text[])',
      [requiredUsers]
    );
    const foundUsernames = new Set(usersRes.rows.map(r => r.username));
    const missingUsers = requiredUsers.filter(u => !foundUsernames.has(u));
    if (missingUsers.length === 0) {
      pass(`All ${requiredUsers.length} Pakistani student demo accounts verified (including Sneha Ali)`);
    } else {
      fail(`Missing required demo users: ${missingUsers.join(', ')}`);
    }

    const tufRes = await client.query('SELECT id, name FROM servers WHERE name = $1 LIMIT 1', ['TUF Study Hub']);
    if (tufRes.rows.length > 0) {
      const tufId = tufRes.rows[0].id;
      pass(`TUF Study Hub server present (${tufId})`);

      const chRes = await client.query('SELECT name, type FROM channels WHERE "serverId" = $1', [tufId]);
      const chNames = new Set(chRes.rows.map(r => r.name));
      for (const reqCh of ['general', 'assignments', 'General Voice', 'Study Lounge']) {
        if (chNames.has(reqCh)) pass(`Channel accessible: #${reqCh}`);
        else fail(`Missing channel in TUF Study Hub: #${reqCh}`);
      }

      const focusRes = await client.query('SELECT name, phase FROM focus_rooms WHERE "serverId" = $1', [tufId]);
      if (focusRes.rows.some(r => r.name === 'Exam Focus')) {
        pass('Focus room "Exam Focus" verified');
      } else {
        fail('Focus room "Exam Focus" missing');
      }
    } else {
      fail('TUF Study Hub server not found');
    }

    const totalMsgs = (await client.query('SELECT count(*)::int AS c FROM messages')).rows[0].c;
    const dmCount = (
      await client.query(`
        SELECT count(*)::int AS c
        FROM direct_conversations dc
        WHERE EXISTS (
          SELECT 1 FROM direct_participants dp JOIN users u ON u.id = dp."userId"
          WHERE dp."conversationId" = dc.id AND u.username = 'sneha'
        )
      `)
    ).rows[0].c;
    if (totalMsgs >= 300) pass(`Populated message history verified: ${totalMsgs} total messages`);
    else warn(`Message count (${totalMsgs}) is lower than expected`);

    if (dmCount >= 6) pass(`Sneha DM / Group DM conversations verified: ${dmCount} active threads`);
    else fail(`Expected at least 6 DMs for Sneha, found ${dmCount}`);
  } catch (err) {
    fail(`Database check error: ${err.message}`);
  } finally {
    await client.end().catch(() => {});
  }

  // 2. Check Express API health & readiness
  try {
    const healthRes = await fetch(`${API_BASE}/api/health`);
    const readyRes = await fetch(`${API_BASE}/api/ready`);
    if (healthRes.ok && readyRes.ok) {
      pass(`Backend API healthy & database ready at ${API_BASE}`);
    } else {
      warn(`Backend API returned health=${healthRes.status}, ready=${readyRes.status}`);
    }
  } catch {
    warn(`Backend API is not currently running at ${API_BASE} (start via npm run dev or npm run start:xampp before live demo)`);
  }

  // 3. Report External API Provider Configuration Honestly
  const envVars = parseEnvFile(ENV_PATH);
  const hasGemini = Boolean(process.env.GEMINI_API_KEY || envVars.GEMINI_API_KEY);
  const hasGoogleTrans = Boolean(process.env.GOOGLE_TRANSLATION_API_KEY || envVars.GOOGLE_TRANSLATION_API_KEY);
  console.log('\n📡 External Provider Availability:');
  console.log(
    `  - AI Chat Assistant:  ${
      hasGemini
        ? 'Google Gemini API key configured (live cloud inference)'
        : 'GEMINI_API_KEY not set -> Honest grounded local-demonstration summary mode'
    }`
  );
  console.log(
    `  - Translation API:    ${
      hasGoogleTrans
        ? 'Google Cloud Translation API v2 key configured'
        : 'GOOGLE_TRANSLATION_API_KEY not set -> Public MyMemory REST API (https://api.mymemory.translated.net) + local dictionary fallback'
    }`
  );

  console.log('\n=======================================================');
  if (failures === 0) {
    console.log('✅ DEMO READINESS CHECK PASSED (Zero data modified)');
  } else {
    console.log(`❌ DEMO READINESS CHECK FOUND ${failures} ISSUE(S)`);
    process.exitCode = 1;
  }
  console.log('=======================================================\n');
}

main().catch(err => {
  console.error('Demo readiness check failed:', err);
  process.exit(1);
});
