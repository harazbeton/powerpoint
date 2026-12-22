import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import blobUploadHandler from './api/blob/upload.js';
import blobLibraryHandler from './api/blob/library.js';
import blobDeleteHandler from './api/blob/delete.js';
import studioGenerateHandler from './api/studio/generate.js';
import studioAnalyzeHandler from './api/studio/analyze.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);

// Lazily initialize v1beta client for Gemini 3.8 TTS so server startup never depends on GEMINI_API_KEY at boot
function createTtsClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  // Use a larger body parser only for the PDF studio endpoints before the default 1mb parser
  app.post('/api/studio/analyze', express.json({ limit: '6mb' }), (req, res) => {
    void studioAnalyzeHandler(req, res);
  });
  app.post('/api/studio/generate', express.json({ limit: '6mb' }), (req, res) => {
    void studioGenerateHandler(req, res);
  });
  app.use(express.json({ limit: '1mb' }));

  app.all('/api/blob/upload', (req, res) => {
    void blobUploadHandler(req, res);
  });
  app.all('/api/blob/library', (req, res) => {
    void blobLibraryHandler(req, res);
  });
  app.all('/api/blob/delete', (req, res) => {
    void blobDeleteHandler(req, res);
  });

  // Server-side Gemini Persian TTS endpoint for slide audio narration
  app.post('/api/tts', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(503).json({
          error: 'کلید Gemini API در تنظیمات سرور (Settings > Secrets) پیکربندی نشده است.',
        });
        return;
      }

      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!rawText) {
        res.status(400).json({ error: 'متن سخنرانی برای تولید صوت الزامی است.' });
        return;
      }

      const text = rawText.slice(0, 3500);
      const requestedVoice =
        typeof req.body?.voiceName === 'string' && ALLOWED_VOICES.has(req.body.voiceName)
          ? req.body.voiceName
          : 'Kore';

      const ttsAi = createTtsClient(apiKey);
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style: 'Clear, natural, academic Persian classroom presenter',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: requestedVoice },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: 'پاسخ صوتی از سرویس TTS دریافت نشد.' });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'خطای غیرمنتظره در تولید صوت اسلاید.';
      console.error('TTS generation error:', err);
      res.status(500).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const localDist = path.resolve(__dirname, 'dist');
    const distDir = fs.existsSync(localDist) ? localDist : path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
