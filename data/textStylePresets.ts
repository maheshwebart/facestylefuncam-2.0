import type { CSSProperties } from 'react';

export type TextStyleCategory = 'Minimal' | '3D' | 'Stroke' | 'Glow' | 'Sticker' | 'Retro';

export type TextStylePreset = {
  id: string;
  label: string;
  category: TextStyleCategory;
  description: string;
  css: CSSProperties;
};

export const TEXT_STYLE_PRESETS: TextStylePreset[] = [
  {
    id: 'minimal',
    label: 'Minimal Caption',
    category: 'Minimal',
    description: 'Clean, thin uppercase caption style.',
    css: {
      fontFamily: '"Space Grotesk", "Inter", system-ui, sans-serif',
      fontWeight: 500,
      letterSpacing: '0.08em',
      color: '#f9fafb',
      textTransform: 'uppercase',
      textShadow: 'none',
      WebkitTextStroke: '0px transparent',
    },
  },
  {
    id: 'bold-block',
    label: 'Bold Block',
    category: 'Minimal',
    description: 'Heavy title, strong readability.',
    css: {
      fontFamily: '"Manrope", "Inter", system-ui, sans-serif',
      fontWeight: 800,
      letterSpacing: '0.04em',
      color: '#f9fafb',
      textShadow: '0 2px 4px rgba(0,0,0,0.55)',
    },
  },
  {
    id: 'soft-caption',
    label: 'Soft Caption',
    category: 'Minimal',
    description: 'Semi-bold, soft dark text with blur shadow.',
    css: {
      fontFamily: '"DM Serif Display", "Playfair Display", serif',
      fontWeight: 600,
      letterSpacing: '0.02em',
      color: '#0f172a',
      textShadow: '0 1px 6px rgba(255,255,255,0.8)',
    },
  },
  {
    id: 'subtle-emboss',
    label: 'Subtle Emboss',
    category: '3D',
    description: 'Light highlight + dark shadow for raised effect.',
    css: {
      color: '#e5e7eb',
      textShadow: '0 1px 0 #fff, 0 -1px 0 rgba(0,0,0,0.3)',
    },
  },
  {
    id: 'deep-emboss',
    label: 'Deep Emboss',
    category: '3D',
    description: 'Pressed into the surface look.',
    css: {
      color: '#d1d5db',
      textShadow: '0 1px 0 rgba(255,255,255,0.3), 0 -2px 0 rgba(15,23,42,0.8)',
    },
  },
  {
    id: 'metallic-bevel',
    label: 'Metallic Bevel',
    category: '3D',
    description: 'Metallic, slightly beveled badge feel.',
    css: {
      fontFamily: '"Bebas Neue", "Oswald", system-ui, sans-serif',
      color: '#facc15',
      textShadow: '-1px -1px 0 #fefce8, 1px 1px 0 #92400e, 0 0 8px rgba(234,179,8,0.6)',
    },
  },
  {
    id: 'single-outline',
    label: 'Single Outline',
    category: 'Stroke',
    description: 'White text with dark outline for busy backgrounds.',
    css: {
      fontFamily: '"DM Sans", "Inter", system-ui, sans-serif',
      color: '#f9fafb',
      WebkitTextStroke: '2px #020617',
      textShadow: '0 2px 4px rgba(0,0,0,0.6)',
    },
  },
  {
    id: 'neon-outline',
    label: 'Neon Outline',
    category: 'Stroke',
    description: 'Bright outline + glow for party vibes.',
    css: {
      fontFamily: '"Space Grotesk", "Inter", system-ui, sans-serif',
      color: '#22d3ee',
      WebkitTextStroke: '2px #0f172a',
      textShadow: '0 0 4px #22d3ee, 0 0 12px #67e8f9',
    },
  },
  {
    id: 'sticker-edge',
    label: 'Sticker Edge',
    category: 'Stroke',
    description: 'Fun sticker look with thick outline.',
    css: {
      fontFamily: '"Manrope", "Inter", system-ui, sans-serif',
      color: '#0f172a',
      WebkitTextStroke: '4px #f9fafb',
      textShadow: '0 4px 8px rgba(0,0,0,0.45)',
    },
  },
  {
    id: 'soft-glow',
    label: 'Soft Glow',
    category: 'Glow',
    description: 'Dreamy glow for romantic looks.',
    css: {
      fontFamily: '"DM Sans", "Inter", system-ui, sans-serif',
      color: '#f9fafb',
      textShadow: '0 0 6px rgba(249,250,251,0.9), 0 0 18px rgba(148,163,184,0.8)',
    },
  },
  {
    id: 'neon-glow',
    label: 'Neon Glow',
    category: 'Glow',
    description: 'Cyberpunk / nightlife neon.',
    css: {
      fontFamily: '"Space Mono", "Inter", system-ui, sans-serif',
      color: '#22c55e',
      textShadow: '0 0 6px #22c55e, 0 0 18px #4ade80, 0 0 32px #22c55e',
    },
  },
  {
    id: 'halo-glow',
    label: 'Halo Glow',
    category: 'Glow',
    description: 'Halo to sit over darker clothes/hair.',
    css: {
      fontFamily: '"DM Sans", "Inter", system-ui, sans-serif',
      color: '#e5e7eb',
      textShadow: '0 0 4px rgba(15,23,42,0.8), 0 0 12px rgba(15,23,42,0.9)',
    },
  },
  {
    id: 'pastel-sticker',
    label: 'Pastel Sticker',
    category: 'Sticker',
    description: 'Cute pill badge with soft shadow.',
    css: {
      fontFamily: '"Manrope", "Inter", system-ui, sans-serif',
      color: '#0f172a',
      background: 'rgba(248,250,252,0.9)',
      padding: '6px 12px',
      borderRadius: '999px',
      boxShadow: '0 4px 12px rgba(15,23,42,0.3)',
    },
  },
  {
    id: 'comic-bubble',
    label: 'Comic Bubble',
    category: 'Sticker',
    description: 'Playful comic bubble with bright outline.',
    css: {
      fontFamily: '"Comic Neue", "Comic Sans MS", cursive, sans-serif',
      fontWeight: 700,
      color: '#111827',
      background: '#fde68a',
      padding: '8px 14px',
      borderRadius: '18px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
      WebkitTextStroke: '1px rgba(0,0,0,0.12)',
    },
  },
  {
    id: 'ribbon-tag',
    label: 'Ribbon Tag',
    category: 'Sticker',
    description: 'Uppercase ribbon for NEW/PREMIUM labels.',
    css: {
      fontFamily: '"DM Sans", "Inter", system-ui, sans-serif',
      color: '#f9fafb',
      background: '#0891b2',
      padding: '4px 10px',
      borderRadius: '999px',
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
      boxShadow: '0 3px 8px rgba(8,145,178,0.5)',
    },
  },
  {
    id: 'contrast-box',
    label: 'Contrast Box',
    category: 'Sticker',
    description: 'High-contrast box for guaranteed readability.',
    css: {
      fontFamily: '"Inter", system-ui, sans-serif',
      color: '#f9fafb',
      background: 'rgba(15,23,42,0.8)',
      padding: '6px 12px',
      borderRadius: '8px',
      boxShadow: '0 3px 10px rgba(0,0,0,0.6)',
    },
  },
  {
    id: 'retro-poster',
    label: 'Retro Poster',
    category: 'Retro',
    description: 'Vintage poster lettering vibe.',
    css: {
      fontFamily: '"Bebas Neue", "Oswald", system-ui, sans-serif',
      fontWeight: 700,
      letterSpacing: '0.12em',
      color: '#f97316',
      textTransform: 'uppercase',
      textShadow: '2px 2px 0 #0f172a',
    },
  },
  {
    id: 'hand-script',
    label: 'Hand Script',
    category: 'Retro',
    description: 'Loose handwritten stroke with soft glow.',
    css: {
      fontFamily: '"Shadows Into Light", "Caveat", cursive',
      fontWeight: 600,
      letterSpacing: '0.05em',
      color: '#f5f3ff',
      textShadow: '0 2px 10px rgba(124,58,237,0.55)',
    },
  },
  {
    id: 'vhs-glitch',
    label: 'VHS Glitch',
    category: 'Retro',
    description: 'Lightweight glitch effect using split shadows.',
    css: {
      fontFamily: '"Space Mono", monospace',
      color: '#e5e7eb',
      textShadow: '-1px 0 #22d3ee, 1px 0 #fb7185',
    },
  },
];
