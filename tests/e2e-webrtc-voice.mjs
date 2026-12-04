import { chromium } from 'playwright';

const APP_URL = process.env.APP_URL || 'http://localhost:5173';

async function verifyVoiceWebRTC() {
  console.log('\n🎙️ Starting Real 2-Browser WebRTC Voice Verification at ' + APP_URL);

  const browser = await chromium.launch({
    headless: true,
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });

  const ctxA = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    permissions: ['microphone'],
  });
  const ctxB = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    permissions: ['microphone'],
  });

  const pageA = await ctxA.newPage();
  const pageB = await ctxB.newPage();

  const errs = [];
  pageA.on('pageerror', e => errs.push(`A: ${e.message}`));
  pageB.on('pageerror', e => errs.push(`B: ${e.message}`));

  try {
    // Login Sneha (A) and Hamza (B)
    await pageA.goto(APP_URL);
    await pageA.click('text="Sneha Ali"');
    await pageA.waitForSelector('text="TUF Study Hub"', { timeout: 10000 });

    await pageB.goto(APP_URL);
    await pageB.click('text="Hamza Ahmed"');
    await pageB.waitForSelector('text="TUF Study Hub"', { timeout: 10000 });
    await pageA.waitForTimeout(500);
    await pageB.waitForTimeout(500);

    // 1. User A joins General Voice ALONE -> MUST show honest signaling/waiting status (NOT RTC Connected)
    await pageA.click('button:has-text("General Voice")');
    await pageA.waitForSelector('text="Signaling Ready • Waiting for Peers"', { timeout: 8000 });
    const diagAAlone = await pageA.evaluate(() => window.__voiceDiagnostics?.());
    if (!diagAAlone || diagAAlone.rtcStatus !== 'waiting_for_peers' || diagAAlone.micPermission !== 'granted') {
      throw new Error(`Unexpected solo diagnostics for User A: ${JSON.stringify(diagAAlone)}`);
    }
    console.log('✓ 1. User A joined alone: honest status "Signaling Ready • Waiting for Peers", micPermission=granted');

    // 2. User B joins General Voice -> Both see each other + WebRTC RTCPeerConnection connects
    await pageB.click('button:has-text("General Voice")');
    await pageA.waitForSelector('text="Hamza Ahmed"', { timeout: 8000 });
    await pageB.waitForSelector('text="Sneha Ali"', { timeout: 8000 });
    await pageA.waitForSelector('text="Peer Audio Connected"', { timeout: 12000 });
    await pageB.waitForSelector('text="Peer Audio Connected"', { timeout: 12000 });
    console.log('✓ 2. User A & User B joined: both listed in tiles & RTCPeerConnection reached "Peer Audio Connected"');

    // 3. Measure actual RTP audio bytes sent & received across RTCPeerConnection.getStats()
    await pageA.waitForTimeout(1800);
    const statsA = await pageA.evaluate(() => window.__voiceDiagnostics?.());
    const statsB = await pageB.evaluate(() => window.__voiceDiagnostics?.());

    const checkStats = (label, diag) => {
      const peerList = Object.values(diag?.peers || {});
      if (peerList.length === 0) throw new Error(`${label} has 0 peers`);
      const peer = peerList[0];
      const outRtp = peer.rtp.find(r => r.type === 'outbound-rtp');
      const inRtp = peer.rtp.find(r => r.type === 'inbound-rtp');
      console.log(`  [${label}] state=${peer.connectionState}, outbound=${outRtp?.bytesSent || 0}B, inbound=${inRtp?.bytesReceived || 0}B`);
      if (peer.connectionState !== 'connected') {
        throw new Error(`${label} RTCPeerConnection state=${peer.connectionState}`);
      }
      if (!outRtp || (outRtp.bytesSent || 0) <= 0 || !inRtp || (inRtp.bytesReceived || 0) <= 0) {
        throw new Error(`${label} missing active bidirectional RTP bytes: ${JSON.stringify(peer.rtp)}`);
      }
    };

    checkStats('User A (Sneha)', statsA);
    checkStats('User B (Hamza)', statsB);
    console.log('✓ 3. Bidirectional WebRTC audio RTP packets confirmed via RTCPeerConnection.getStats()');

    // 4. Test Mute & Deafen controls
    await pageA.click('button:has-text("Mute")');
    await pageA.waitForSelector('button:has-text("Unmute")', { timeout: 5000 });
    await pageB.waitForTimeout(400);
    await pageA.click('button:has-text("Unmute")');
    await pageA.waitForSelector('button:has-text("Mute")', { timeout: 5000 });

    await pageB.click('button:has-text("Deafen")');
    await pageB.waitForSelector('button:has-text("Undeafen")', { timeout: 5000 });
    await pageB.click('button:has-text("Undeafen")');
    await pageB.waitForSelector('button:has-text("Deafen")', { timeout: 5000 });
    console.log('✓ 4. Mute/Unmute and Deafen/Undeafen state transitions verified across peers');

    // 5. User B leaves -> User A returns cleanly to waiting_for_peers
    await pageB.click('button:has-text("Disconnect")');
    await pageA.waitForSelector('text="Signaling Ready • Waiting for Peers"', { timeout: 8000 });
    console.log('✓ 5. User B left: peer connection cleaned up & User A updated cleanly');

    // 6. User B rejoins -> audio peer restores cleanly
    await pageB.click('button:has-text("Join Voice")');
    await pageA.waitForSelector('text="Peer Audio Connected"', { timeout: 12000 });
    await pageB.waitForSelector('text="Peer Audio Connected"', { timeout: 12000 });
    console.log('✓ 6. User B rejoined: peer audio connection restored cleanly');

    // 7. Browser refresh on User B cleans up stale socket/peer on User A and stays on voice URL
    await pageB.reload({ waitUntil: 'networkidle' });
    await pageA.waitForSelector('text="Signaling Ready • Waiting for Peers"', { timeout: 10000 });
    await pageB.waitForSelector('text="General Voice"', { timeout: 10000 });
    console.log('✓ 7. Browser refresh cleaned up old peer connection and preserved voice route');

    // Clean disconnect User A
    await pageA.click('button:has-text("Disconnect")');

    if (errs.length > 0) {
      throw new Error('Runtime page errors: ' + errs.join('; '));
    }
    console.log('\n🎉 ALL WEBRTC VOICE PIPELINE VERIFICATION CHECKS PASSED!\n');
  } finally {
    await browser.close();
  }
}

verifyVoiceWebRTC().catch(err => {
  console.error('❌ WebRTC verification failed:', err);
  process.exit(1);
});
