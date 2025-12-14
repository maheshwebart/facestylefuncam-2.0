
import React from 'react';
import { Style } from '../types';
import { LockIcon } from './icons';

interface StyleButtonProps {
  style: Style;
  isSelected: boolean;
  onSelect: (style: Style) => void;
  isLocked?: boolean;
  onLockedSelect?: (style: Style) => void;
  likeCount?: number;
  onLike?: (style: Style) => void;
}

const StyleButton: React.FC<StyleButtonProps> = ({ style, isSelected, onSelect, isLocked = false, onLockedSelect, likeCount = 0, onLike }) => {
  const Icon = style.icon;
  const hasStickerArt = Boolean(style.stickerAsset);
  const tierBadge = style.tier === 'elite' ? 'Elite' : style.tier === 'pro' ? 'Pro' : null;
  const handleClick = () => {
    if (isLocked) {
      onLockedSelect?.(style);
      return;
    }
    onSelect(style);
  };
  return (
    <div
      onClick={handleClick}
      className={`relative cursor-pointer flex flex-col items-center justify-center p-2 rounded-lg border-2 transition-all duration-200 aspect-square ${
        isSelected
          ? 'border-cyan-400 bg-cyan-500/20'
          : 'border-slate-600 bg-slate-700/50 hover:bg-slate-700 hover:border-slate-500'
      }`}
    >
      {tierBadge && (
        <span
          className={`absolute right-1.5 top-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold shadow-md ${
            tierBadge === 'Elite' ? 'bg-amber-400 text-slate-900' : 'bg-cyan-300 text-slate-900'
          }`}
        >
          {tierBadge}
        </span>
      )}
      {hasStickerArt ? (
        <div className="mb-1 flex h-12 w-12 items-center justify-center">
          <img
            src={style.stickerAsset}
            alt={style.name}
            className="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
            loading="lazy"
          />
        </div>
      ) : (
        <Icon className={`w-7 h-7 mb-1 ${isSelected ? 'text-cyan-300' : 'text-slate-300'}`} />
      )}
      <h3 className="text-xs font-medium text-center text-white">{style.name}</h3>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onLike?.(style);
        }}
        className="mt-1 inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-100 hover:border-amber-200 hover:text-white"
      >
        <span aria-hidden="true">★</span>
        <span>{likeCount}</span>
      </button>
      {isLocked && (
        <div className="pointer-events-none absolute inset-0 rounded-lg bg-slate-950/65 backdrop-blur-[2px] flex flex-col items-center justify-center space-y-1">
          <LockIcon className="w-4 h-4 text-white" />
          <span className="text-[10px] font-semibold uppercase tracking-wide text-white">Upgrade</span>
        </div>
      )}
    </div>
  );
};

export default StyleButton;
