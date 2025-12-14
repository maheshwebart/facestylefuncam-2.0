
import React from 'react';
import { useAppState } from '../hooks/useAppState';
import { useAuth } from '../hooks/useAuth';
import { TrashIcon } from './icons';
import { HistoryItem } from '../types';

const ReplayIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M6 4l-3 3 3 3" />
    <path d="M17 10a7 7 0 0 0-12-4.2" />
    <path d="M14 16l3-3-3-3" />
    <path d="M3 10a7 7 0 0 0 12 4.2" />
  </svg>
);

interface CreationHistoryProps {
  selectable?: boolean;
  onSelect?: (item: HistoryItem) => void;
}

const CreationHistory: React.FC<CreationHistoryProps> = ({ selectable, onSelect }) => {
  const { history, removeHistoryItem, membershipTier, requestHistoryReplay, setNotification } = useAppState();
  const { user } = useAuth();
  const isElite = membershipTier === 'elite';
  const storageMessage = user
    ? 'Signed-in looks sync to your account automatically. Regenerated results may vary slightly, so keep the ones you love.'
    : 'Guest history lives only in this browser. Clearing cache, private windows, or switching devices can erase it, and regenerations may still vary.';

  const handleReplay = (item: HistoryItem) => {
    if (!isElite) {
      setNotification({ message: 'Replays are available on the Elite plan.', type: 'error' });
      return;
    }
    if (!item.styleIds || item.styleIds.length === 0) {
      setNotification({ message: 'This look was saved before replay data was available.', type: 'error' });
      return;
    }
    if (!item.originalImage) {
      setNotification({ message: 'Original image missing. Please upload a new photo.', type: 'error' });
      return;
    }
    requestHistoryReplay(item);
    setNotification({ message: 'Loading your saved look…', type: 'success' });
  };

  const handleSelect = (item: HistoryItem) => {
    if (onSelect) {
      onSelect(item);
    }
  };

  if (history.length === 0) {
    return (
      <div className="mt-12 bg-slate-800/50 border border-slate-700 rounded-lg p-8 text-center">
        <h2 className="text-2xl font-bold text-white mb-2">Creation History</h2>
        <p className="text-slate-400">Your generated images will appear here.</p>
        <p className="text-xs text-slate-500 mt-3">{storageMessage}</p>
      </div>
    );
  }

  return (
    <div className={selectable ? "mt-4" : "mt-12"}>
      {!selectable && (
        <>
          <h2 className="text-3xl font-bold text-white mb-2 text-center">Creation History</h2>
          <p className="text-center text-sm text-slate-400 mb-6">{storageMessage}</p>
        </>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {history.map(item => (
          <div
            key={item.id}
            className={`bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden group relative transition-all ${selectable ? 'cursor-pointer hover:ring-2 hover:ring-cyan-500' : ''}`}
            onClick={selectable ? () => handleSelect(item) : undefined}
          >
            <img src={item.styledImage} alt={`Styled with ${item.styleName}`} className="w-full h-auto aspect-square object-cover" />

            {!selectable && (
              <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end">
                <h3 className="font-bold text-white">{item.styleName}</h3>
                <p className="text-xs text-slate-300">{new Date(item.timestamp).toLocaleString()}</p>
              </div>
            )}

            {selectable && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="bg-cyan-500 text-white font-bold px-4 py-2 rounded-full shadow-lg">Select Fighter</span>
              </div>
            )}

            {!selectable && item.styleLabels && item.styleLabels.length > 0 && (
              <div className="p-3 flex flex-wrap gap-2 border-t border-slate-700 bg-slate-900/60">
                {item.styleLabels.map((label) => (
                  <span key={`${item.id}-${label}`} className="text-[11px] font-semibold uppercase tracking-wide text-cyan-200 bg-cyan-500/10 border border-cyan-500/40 rounded-full px-2 py-0.5">
                    {label}
                  </span>
                ))}
              </div>
            )}

            {!selectable && (
              <div className="p-3 flex items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/70">
                <button
                  onClick={(e) => { e.stopPropagation(); removeHistoryItem(item.id); }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-300 hover:text-red-200 transition-colors"
                  aria-label="Delete history item"
                >
                  <TrashIcon className="w-4 h-4" />
                  Delete
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); handleReplay(item); }}
                  disabled={!isElite}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${isElite ? 'bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                >
                  <ReplayIcon className="w-4 h-4" />
                  Recreate
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default CreationHistory;
