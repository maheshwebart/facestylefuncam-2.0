import express from 'express';
import multer from 'multer';
import fetch, { Blob, FormData } from 'node-fetch';
import fs from 'fs';
import path from 'path';

// Simple Grok video proxy to avoid browser CORS blocks.
// Usage: node proxy/grok-proxy.js (reads keys from .env.local/.env or process env).

// Lightweight env loader (avoids extra deps).
const loadEnvFromFile = (filename) => {
  const full = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(full)) return;
  const content = fs.readFileSync(full, 'utf8');
  content.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) return;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (key && !process.env[key]) {
      process.env[key] = value;
    }
  });
};

// Load .env.local first, then .env
loadEnvFromFile('.env.local');
loadEnvFromFile('.env');

const upload = multer();
const app = express();

const PORT = process.env.GROK_PROXY_PORT || 8787;
const TARGET =
  process.env.GROK_VIDEO_TARGET ||
  process.env.GROK_VIDEO_URL ||
  process.env.XAI_VIDEO_URL ||
  'https://api.x.ai/v1/video';

const getApiKey = () =>
  process.env.VITE_GROK_API_KEY || process.env.XAI_API_KEY || process.env.GROK_API_KEY || '';

// Basic CORS
app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.post('/video', upload.single('image'), async (req, res) => {
  const apiKey = getApiKey();
  if (!apiKey) {
    return res.status(400).send('Missing Grok API key on proxy');
  }
  if (!req.file) {
    return res.status(400).send('Missing image file');
  }

  try {
    const form = new FormData();
    form.append('image', new Blob([req.file.buffer]), req.file.originalname || 'image.jpg');
    form.append('duration', req.body.duration || '6');
    if (req.body.prompt) {
      form.append('prompt', req.body.prompt);
    }

    const upstream = await fetch(TARGET, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });

    const contentType = upstream.headers.get('content-type') || 'text/plain';
    const body = await upstream.text();
    res.status(upstream.status).set('content-type', contentType).send(body);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown proxy error';
    res.status(502).send(`Proxy error: ${message}`);
  }
});

app.listen(PORT, () => {
  console.log(`Grok proxy listening on http://localhost:${PORT}/video -> ${TARGET}`);
  if (TARGET.includes(`localhost:${PORT}`)) {
    console.warn('Warning: TARGET points to this proxy, which would loop. Set GROK_VIDEO_TARGET to the real Grok endpoint.');
  }
});
