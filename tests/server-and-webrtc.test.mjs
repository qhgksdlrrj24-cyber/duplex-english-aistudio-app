import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server.mjs';

function startTestServer(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('10.1 GET /api/health reports gemini-live-duplex-1 model and server key status', async () => {
  const app = createApp({ serverApiKey: 'AIzaTestKey1234567890' });
  const { server, baseUrl } = await startTestServer(app);
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.model, 'gemini-live-duplex-1');
    assert.equal(body.hasServerKey, true);
  } finally {
    server.close();
  }
});

test('10.2 POST /api/live-token returns 503 when neither server key nor BYOK header is provided', async () => {
  const app = createApp({ serverApiKey: '' });
  const { server, baseUrl } = await startTestServer(app);
  try {
    const res = await fetch(`${baseUrl}/api/live-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier: 'K2', memory: { displayName: 'Mina' } }),
    });
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.error, 'MISSING_GEMINI_API_KEY');
  } finally {
    server.close();
  }
});

test('10.3 POST /api/live-token mints interactionId + authToken with store:false and rejects thinking_level:minimal', async () => {
  const captured = [];
  class MockGoogleGenAI {
    constructor(opts) {
      captured.push({ ctor: opts });
      this.interactions = {
        create: async (payload) => {
          captured.push({ payload });
          return { id: 'inter_duplex_001' };
        },
        auth_tokens: {
          create: async (id, opts2) => {
            captured.push({ tokenId: id, tokenOpts: opts2 });
            return { auth_token: 'ephemeral_tok_abc123' };
          },
        },
      };
    }
  }

  const app = createApp({ GenAIClass: MockGoogleGenAI, serverApiKey: 'AIzaServerSecret123456' });
  const { server, baseUrl } = await startTestServer(app);
  try {
    // 1. Valid K2 token mint
    const okRes = await fetch(`${baseUrl}/api/live-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier: 'K2', memory: { displayName: 'Mina' }, thinkingLevel: 'low' }),
    });
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.interactionId, 'inter_duplex_001');
    assert.equal(okBody.authToken, 'ephemeral_tok_abc123');
    assert.equal(okBody.model, 'gemini-live-duplex-1');

    const sentPayload = captured.find((c) => c.payload)?.payload;
    assert.equal(sentPayload.model, 'gemini-live-duplex-1');
    assert.equal(sentPayload.store, false);
    assert.equal(sentPayload.generation_config.thinking_level, 'low');

    // 2. Reject unsupported thinking_level: "minimal"
    const badRes = await fetch(`${baseUrl}/api/live-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tier: 'K2', thinkingLevel: 'minimal' }),
    });
    assert.equal(badRes.status, 400);
  } finally {
    server.close();
  }
});

test('10.4 Production Express server serves built Vite dist/index.html and 3D assets', async () => {
  const app = createApp({ serverApiKey: '' });
  const { server, baseUrl } = await startTestServer(app);
  try {
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('<div id="root"'), 'Expected React root mount');

    const imgRes = await fetch(`${baseUrl}/assets/leo_jump_cheer.jpg`);
    assert.equal(imgRes.status, 200);
    const buf = await imgRes.arrayBuffer();
    assert.ok(buf.byteLength > 10000, 'Expected valid 3D JPEG asset');
  } finally {
    server.close();
  }
});
