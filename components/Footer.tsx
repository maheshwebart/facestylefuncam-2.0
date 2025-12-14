import React from 'react';
import { LEGAL_LINKS } from '../pages/legalContent';
import { LogoIcon } from './icons';
import { getDiscordInviteUrl } from '../utils/communityLinks';

interface FooterProps {
  onNavigate?: (path: string) => void;
  onTryNow?: () => void;
}

const Footer: React.FC<FooterProps> = ({ onNavigate, onTryNow }) => {
  const discordUrl = getDiscordInviteUrl();
  const handleLinkClick = (event: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigate) {
      return;
    }
    event.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="bg-slate-900 border-t border-slate-800 mt-12">
      <div className="container mx-auto px-6 py-8 text-center text-slate-400 text-sm space-y-5">
        <div className="flex flex-col items-center gap-2 text-white">
          <LogoIcon className="h-12 w-12 drop-shadow-[0_10px_22px_rgba(54,197,229,0.28)]" />
          <p className="text-lg font-semibold tracking-tight">
            FaceStyle<span className="text-cyan-200">.fun</span>
          </p>
          <p className="text-xs font-medium uppercase tracking-[0.4em] text-cyan-200/60">
            AI makeovers in seconds
          </p>
        </div>
        <button
          type="button"
          onClick={() => onTryNow?.()}
          className="inline-flex items-center justify-center rounded-full bg-cyan-500/90 px-5 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-cyan-400"
        >
          Try FaceStyle.fun now
        </button>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          <a
            href={discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-indigo-300 hover:text-indigo-200 transition-colors"
          >
            Join our Discord
          </a>
          <a
            href="/face-card"
            onClick={(event) => handleLinkClick(event, '/face-card')}
            className="hover:text-cyan-400 transition-colors font-semibold"
          >
            Face Card
          </a>
          <a
            href="/blog"
            onClick={(event) => handleLinkClick(event, '/blog')}
            className="hover:text-cyan-400 transition-colors font-semibold"
          >
            Blog
          </a>
          <a
            href="/gallery"
            onClick={(event) => handleLinkClick(event, '/gallery')}
            className="hover:text-cyan-400 transition-colors font-semibold"
          >
            Gallery
          </a>
          {LEGAL_LINKS.map((link) => (
            <a
              key={link.path}
              href={link.path}
              onClick={(event) => handleLinkClick(event, link.path)}
              className="hover:text-cyan-400 transition-colors"
            >
              {link.label}
            </a>
          ))}
        </div>
        <p>&copy; {new Date().getFullYear()} FaceStyleFun. All Rights Reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
