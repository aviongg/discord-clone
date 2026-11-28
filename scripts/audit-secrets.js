const { execSync } = require('child_process');

const patterns = [
  { name: 'GitHub Token', regex: /gh[pousr]_[A-Za-z0-9_]{36,255}/ },
  { name: 'Google API Key', regex: /AIza[0-9A-Za-z_-]{35}/ },
  { name: 'Private Key', regex: /-----BEGIN (?:RSA|OPENSSH|EC|DSA|PGP|ENCRYPTED|PRIVATE) KEY/ },
  { name: 'AWS Access Key', regex: /AKIA[0-9A-Z]{16}/ },
  { name: 'Slack Token', regex: /xox[baprs]-[0-9a-zA-Z-]{10,}/ },
  { name: 'Generic Secret Assignment', regex: /(?:api[_-]?key|session[_-]?secret|jwt[_-]?secret)\s*[:=]\s*["']([A-Za-z0-9+/=_-]{20,})["']/i }
];

const commitList = execSync('git rev-list --all').toString().trim().split('\n');
console.log(`Auditing ${commitList.length} historical commits...`);

let findings = [];
for (const commit of commitList) {
  const diff = execSync(`git show ${commit}`).toString();
  for (const p of patterns) {
    const match = diff.match(p.regex);
    if (match) {
      const val = match[0];
      if (val.includes('discord-clone-secure-session-secret-change-in-production') || val.includes('dummy') || val.includes('change-in-production')) {
        continue;
      }
      findings.push({ commit: commit.substring(0, 8), pattern: p.name, sample: val.slice(0, 12) + '...' });
    }
  }
}

// Check for any committed .env or sqlite or private keys in the tree
const allFiles = execSync('git log --all --full-history --name-only --format=""').toString().split('\n').filter(Boolean);
const sensitiveFiles = allFiles.filter(f =>
  f.endsWith('.pem') || f.endsWith('.key') || f.endsWith('.pfx') || f.endsWith('.env') || f.endsWith('.env.local') || f.endsWith('.id_rsa') || f.endsWith('.sqlite') || f.endsWith('.bak')
);

console.log('--- Sensitive File Name Scan ---');
console.log(`Found sensitive filenames in history: ${sensitiveFiles.length}`);
if (sensitiveFiles.length > 0) {
  console.log(Array.from(new Set(sensitiveFiles)));
}

console.log('--- Secret Pattern Findings ---');
if (findings.length === 0) {
  console.log('✓ SUCCESS: 0 actual secrets, tokens, or credentials found across entire Git history.');
} else {
  console.log('WARNING findings:', JSON.stringify(findings, null, 2));
}
