import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { handleCreateLiveToken } from './server/liveTokenRoute.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp({
  GenAIClass = GoogleGenAI,
  serverApiKey = process.env.GEMINI_API_KEY,
  distDir = path.join(__dirname, 'dist'),
} = {}) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      model: 'gemini-live-duplex-1',
      hasServerKey: Boolean(serverApiKey),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/live-token', async (req, res) => {
    try {
      const {
        tier = 'K2',
        memory = {},
        voice = 'Fola',
        thinkingLevel = 'low',
      } = req.body || {};

      const byokApiKey = req.headers['x-gemini-api-key']
        ? String(req.headers['x-gemini-api-key']).trim()
        : null;

      const result = await handleCreateLiveToken({
        GoogleGenAI: GenAIClass,
        serverApiKey,
        byokApiKey,
        tier,
        memory,
        voice,
        thinkingLevel,
      });

      return res.status(200).json({
        interactionId: result.interactionId,
        authToken: result.authToken,
        model: 'gemini-live-duplex-1',
      });
    } catch (err) {
      const msg = err?.message || 'UNKNOWN_ERROR';
      if (msg === 'MISSING_GEMINI_API_KEY') {
        return res.status(503).json({
          error: 'MISSING_GEMINI_API_KEY',
          message: '서버에 GEMINI_API_KEY가 설정되지 않았습니다. 학부모·API 설정에서 BYOK 키를 입력하거나 시뮬레이션 모드를 사용하세요.',
        });
      }
      if (msg.includes('UNSUPPORTED_THINKING_LEVEL') || msg.includes('INVALID')) {
        return res.status(400).json({ error: msg });
      }
      return res.status(500).json({ error: 'LIVE_TOKEN_FAILED', message: msg });
    }
  });

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  const port = Number(process.env.PORT || 8080);
  const app = createApp();
  app.listen(port, '0.0.0.0', () => {
    console.log(`[Duplex Talk] Server listening on http://0.0.0.0:${port}`);
  });
}
