import express from 'express';
import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

// Loads .env.local then .env for API keys.
const loadEnvFromFile = (filename) => {
  const full = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(full)) return;
  fs.readFileSync(full, 'utf8')
    .split('\n')
    .forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      const idx = trimmed.indexOf('=');
      if (idx === -1) return;
      const key = trimmed.slice(0, idx).trim();
      const value = trimmed.slice(idx + 1).trim();
      if (key && !process.env[key]) {
        process.env[key] = value;
      }
    });
};

loadEnvFromFile('.env.local');
loadEnvFromFile('.env');

const app = express();
app.use(express.json({ limit: '12mb' }));

const PORT = process.env.FACE_CARD_PROXY_PORT || 8790;
const API_KEY =
  process.env.VITE_GEMINI_API_KEY ||
  process.env.GEMINI_API_KEY ||
  process.env.GOOGLE_API_KEY ||
  process.env.GOOGLE_GENAI_API_KEY ||
  '';

const MODEL = process.env.FACE_CARD_MODEL || 'imagen-3.0-generate-001';

// Basic CORS for local dev.
app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

const genAI = API_KEY ? new GoogleGenAI({ apiKey: API_KEY }) : null;

const buildPrompt = (emotionId, userText, styleHint) => {
  const emotionLabel = emotionId.replace('_', ' ');
  return [
    `Generate a high-quality greeting card image featuring a person.`,
    `Vibe/Emotion: ${emotionLabel}.`,
    `The person should have the same hairstyle and general look as the reference image provided.`,
    `IMPORTANT: The card MUST include visible, artistic text/typography integrated into the design.`,
    userText ? `Text to display: "${userText}"` : `Text to display: A caption matching the ${emotionLabel} vibe.`,
    `Style: Cinematic, highly detailed, photorealistic but with graphic design elements for the text.`,
    `Typography: 3D, Bold, Elegant, or Handwritten (matching the vibe).`,
    styleHint ? styleHint : '',
  ]
    .filter(Boolean)
    .join(' ');
};

const fetchImageAsBase64 = async (url) => {
  if (typeof url === 'string' && url.startsWith('data:')) {
    const commaIndex = url.indexOf(',');
    if (commaIndex === -1) {
      throw new Error('Malformed data URL');
    }
    const meta = url.slice(5, commaIndex);
    const payload = url.slice(commaIndex + 1);
    if (meta.includes(';base64')) {
      return payload;
    }
    return Buffer.from(decodeURIComponent(payload), 'utf8').toString('base64');
  }
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Failed to fetch image: ${resp.status}`);
  }
  const buffer = await resp.arrayBuffer();
  return Buffer.from(buffer).toString('base64');
};

app.post('/face-card', async (req, res) => {
  if (!genAI || !API_KEY) {
    return res.status(500).json({ error: 'Missing Gemini API key' });
  }
  const { emotionId, imageUrl, userText, styleHint } = req.body || {};
  if (!emotionId || !imageUrl) {
    return res.status(400).json({ error: 'emotionId and imageUrl are required' });
  }

  try {
    const base64 = await fetchImageAsBase64(imageUrl);
    const prompt = buildPrompt(emotionId, userText, styleHint);

    // First request: get a tight headline/subline for the card.
    let caption = userText ? userText : '';
    if (!caption) {
      const captionPrompt = [
        `Write a two-line greeting card caption for the "${emotionId}" emotion.`,
        'Line 1: 2-4 words, all caps, energetic headline.',
        'Line 2: 3-7 words, supportive sub-line.',
        userText ? `Incorporate this idea: "${userText}".` : '',
      ]
        .filter(Boolean)
        .join(' ');
      const captionResult = await genAI.models.generateContent({
        model: MODEL,
        contents: [{ role: 'user', parts: [{ text: captionPrompt }] }],
      });
      const captionParts = captionResult?.candidates?.[0]?.content?.parts ?? [];
      const generated = captionParts
        .map((part) => part.text?.trim())
        .filter(Boolean)
        .join('\n')
        .trim();
      if (generated) {
        caption = generated;
      }
    }
    if (!caption) {
      caption = 'Feeling this moment.';
    }

    // Second request: ask Gemini to generate a PNG card.
    const imageResult = await genAI.models.generateContent({
      model: MODEL,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: [
                prompt,
                `Use the following caption on the card: "${caption.replace(/\n+/g, ' ')}"`,
                'Embed bold greeting-card typography, candid pose, and color-matched background.',
                'Return the rendered PNG.',
              ].join(' '),
            },
            {
              inlineData: {
                data: base64,
                mimeType: 'image/png',
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'image/png',
      },
    });

    const imageParts = imageResult?.candidates?.[0]?.content?.parts ?? [];
    const inline = imageParts.find((part) => part.inlineData?.data);
    if (!inline?.inlineData?.data) {
      throw new Error('No image returned from Gemini');
    }

    const imageDataUrl = `data:image/png;base64,${inline.inlineData.data}`;

    res.json({
      caption,
      alternatives: [],
      imageDataUrl,
    });
  } catch (error) {
    console.error('Face Card proxy error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(502).json({ error: message });
  }
});

app.listen(PORT, () => {
  console.log(`Face Card proxy listening on http://localhost:${PORT}/face-card (model: ${MODEL})`);
});
