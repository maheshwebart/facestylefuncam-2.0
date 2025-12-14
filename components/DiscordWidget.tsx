import React, { useEffect } from 'react';
import { DiscordIcon } from './icons';
import {
  getDiscordInviteUrl,
  getDiscordWidgetId,
  getDiscordCrateConfig,
  DISCORD_MESSAGE_POINTS,
  DiscordCrateConfig,
} from '../utils/communityLinks';

declare global {
  interface Window {
    Crate?: new (config: DiscordCrateConfig) => unknown;
    __facestyleDiscordCrateLoaded?: boolean;
  }
}

interface DiscordWidgetProps {
  headline?: string;
  description?: string;
  compact?: boolean;
  showWidget?: boolean;
  ctaLabel?: string;
}

const DiscordWidget: React.FC<DiscordWidgetProps> = ({
  headline = 'Join the FaceStyle Discord',
  description = 'Swap transformations, request inspo boards, and unlock community-only drops.',
  compact = false,
  showWidget = true,
  ctaLabel = 'Join Discord',
}) => {
  const inviteUrl = getDiscordInviteUrl();
  const widgetId = getDiscordWidgetId();
  const crateConfig = getDiscordCrateConfig();

  useEffect(() => {
    if (!crateConfig || typeof window === 'undefined' || window.__facestyleDiscordCrateLoaded) {
      return;
    }

    const initializeCrate = () => {
      if (window.Crate && !window.__facestyleDiscordCrateLoaded) {
        window.__facestyleDiscordCrateLoaded = true;
        try {
          new window.Crate(crateConfig);
        } catch (error) {
          console.warn('Discord crate initialization failed:', error);
        }
      }
    };

    if (window.Crate) {
      initializeCrate();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@widgetbot/crate@3';
    script.async = true;
    script.defer = true;
    script.addEventListener('load', initializeCrate);
    document.body.appendChild(script);

    return () => {
      script.removeEventListener('load', initializeCrate);
    };
  }, [crateConfig]);

  return (
    <div className="rounded-3xl border border-slate-700 bg-slate-900/70 p-5 text-slate-200 space-y-4 shadow-xl shadow-cyan-500/10">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300">
          <DiscordIcon className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <p className="text-lg font-semibold text-white">{headline}</p>
          <p className="text-sm text-slate-400">{description}</p>
        </div>
      </div>

      {!compact && (
        <ul className="space-y-2 text-sm text-slate-300">
          {DISCORD_MESSAGE_POINTS.map((point) => (
            <li key={point} className="flex items-start gap-2">
              <span aria-hidden="true">✨</span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      )}

      {showWidget && widgetId && (
        <iframe
          title="FaceStyle Discord Widget"
          className="w-full rounded-2xl border border-slate-800"
          src={`https://discord.com/widget?id=${widgetId}&theme=dark`}
          height={compact ? 180 : 260}
          allowTransparency
          sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"
        />
      )}

      <a
        href={inviteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-500/90 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
      >
        <DiscordIcon className="h-4 w-4" />
        {ctaLabel}
      </a>
    </div>
  );
};

export default DiscordWidget;
