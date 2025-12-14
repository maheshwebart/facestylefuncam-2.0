export type EmotionId =
  | 'happy'
  | 'sad'
  | 'angry'
  | 'proud'
  | 'sorry'
  | 'thankful'
  | 'encouraging'
  | 'fun'
  | 'missing_you'
  | 'check_in';

export interface EmotionConfig {
  id: EmotionId;
  label: string;
  emoji: string;
  defaultPromptHint: string;
}

export interface FaceCardResult {
  caption: string;
  alternatives?: string[];
  cardImageUrl: string;
}

export const EMOTIONS: EmotionConfig[] = [
  {
    id: 'happy',
    label: 'Happy',
    emoji: '😊',
    defaultPromptHint: 'Create a short, positive, joyful one-line caption for a happy face card. Max 12 words. No emojis.',
  },
  {
    id: 'angry',
    label: 'A Little Angry',
    emoji: '😠',
    defaultPromptHint: 'Create a short, playful line expressing mild frustration without being abusive. Max 12 words. No emojis.',
  },
  {
    id: 'proud',
    label: 'Proud',
    emoji: '💪',
    defaultPromptHint: 'Create a confident one-line caption showing self-pride or a small achievement. Max 12 words. No emojis.',
  },
  {
    id: 'sorry',
    label: 'Sorry',
    emoji: '🥺',
    defaultPromptHint: 'Create a sincere one-line apology to send to a friend. Max 14 words. No emojis.',
  },
  {
    id: 'thankful',
    label: 'Thankful',
    emoji: '🙏',
    defaultPromptHint: 'Create a short, warm one-line thank you message. Max 12 words. No emojis.',
  },
  {
    id: 'encouraging',
    label: 'Encouraging',
    emoji: '🤝',
    defaultPromptHint: 'Create a one-line supportive message for someone stressed or tired. Max 14 words. No emojis.',
  },
  {
    id: 'fun',
    label: 'Just for Fun',
    emoji: '😜',
    defaultPromptHint: 'Create a playful, meme-friendly one-line caption. Max 10 words. No emojis.',
  },
  {
    id: 'missing_you',
    label: 'Missing You',
    emoji: '💭',
    defaultPromptHint: 'Create a one-line caption about missing someone, warm and gentle. Max 14 words. No emojis.',
  },
  {
    id: 'check_in',
    label: 'Check-In',
    emoji: '👋',
    defaultPromptHint: 'Create a gentle one-line check-in message asking how someone is. Max 14 words. No emojis.',
  },
];

export async function generateFaceCardImage(params: {
  emotionId: EmotionId;
  baseImageUrl: string;
  userText?: string;
  styleHint?: string;
}): Promise<FaceCardResult> {
  const endpoint = (import.meta as any).env?.VITE_FACE_CARD_API || '/face-card';
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emotionId: params.emotionId,
        imageUrl: params.baseImageUrl,
        userText: params.userText,
        styleHint: params.styleHint,
      }),
    });
    if (!response.ok) {
      throw new Error(`Face card API error: ${response.status}`);
    }
    const json = await response.json();
    if (json?.caption && json?.imageDataUrl) {
      return {
        caption: json.caption,
        alternatives: json.alternatives || [],
        cardImageUrl: json.imageDataUrl,
      };
    }
  } catch (error) {
    console.warn('Face card API fallback triggered', error);
  }

  // Fallback: themed gradient + minimal SVG text.
  const gradients: Record<EmotionId, { start: string; end: string }> = {
    happy: { start: '#fef08a', end: '#f9a8d4' },
    sad: { start: '#334155', end: '#0f172a' },
    angry: { start: '#f97316', end: '#b91c1c' },
    proud: { start: '#c084fc', end: '#2563eb' },
    sorry: { start: '#94a3b8', end: '#475569' },
    thankful: { start: '#34d399', end: '#22c55e' },
    encouraging: { start: '#38bdf8', end: '#14b8a6' },
    fun: { start: '#f472b6', end: '#a855f7' },
    missing_you: { start: '#60a5fa', end: '#1e3a8a' },
    check_in: { start: '#cbd5f5', end: '#6366f1' },
  };
  const gradient = gradients[params.emotionId] ?? gradients.happy;
  const headline = (params.userText || 'Feeling this moment.').slice(0, 60);
  const safeHeadline = headline.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000">
    <defs>
      <linearGradient id="bg" gradientTransform="rotate(135)">
        <stop stop-color="${gradient.start}" offset="0%"/>
        <stop stop-color="${gradient.end}" offset="100%"/>
      </linearGradient>
      <linearGradient id="shine" gradientTransform="rotate(135)">
        <stop stop-color="#ffffff" stop-opacity="0.25" />
        <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
      </linearGradient>
    </defs>
    <rect width="800" height="1000" rx="48" fill="url(#bg)"/>
    <rect width="800" height="1000" rx="48" fill="url(#shine)"/>
    <text x="50%" y="55%" text-anchor="middle" font-size="68" fill="#fff" font-family="'Segoe UI', 'Helvetica Neue', sans-serif" font-weight="700">
      ${safeHeadline}
    </text>
    <text x="50%" y="62%" text-anchor="middle" font-size="32" fill="#f1f5f9" font-family="'Segoe UI', 'Helvetica Neue', sans-serif">
      ${params.emotionId.replace('_', ' ').toUpperCase()}
    </text>
  </svg>`;
  const cardImageUrl = `data:image/svg+xml;base64,${btoa(svg)}`;
  return {
    cardImageUrl,
    caption: params.userText || 'Feeling this moment.',
    alternatives: [],
  };
}
