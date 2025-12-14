import React, { useState } from 'react';
import { UploadIcon } from './icons';

const CollapseIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M7.5 5l5 5-5 5" />
  </svg>
);

interface QuickActionRailProps {
  onUpload: () => void;
}

const QuickActionRail: React.FC<QuickActionRailProps> = ({ onUpload }) => {
  const [collapsed, setCollapsed] = useState(false);

  const collapsedButton = (
    <button
      type="button"
      onClick={() => setCollapsed(false)}
      className="group rounded-l-2xl rounded-r-none border border-cyan-400/60 bg-slate-950/90 px-3 py-4 text-left text-white shadow-[0_12px_25px_rgba(6,182,212,0.25)] hover:border-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
      aria-label="Open quick upload panel"
    >
      <div className="flex flex-col items-center gap-2">
        <UploadIcon className="w-6 h-6 text-cyan-300 group-hover:text-white transition-colors" />
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-200">Try now</span>
      </div>
    </button>
  );

  return (
    <div className="hidden lg:flex fixed top-1/2 right-0 -translate-y-1/2 z-40">
      {collapsed ? (
        collapsedButton
      ) : (
        <div className="rounded-l-3xl rounded-r-none border border-cyan-400/50 bg-slate-950/90 backdrop-blur px-6 py-6 w-64 drop-shadow-[0_18px_48px_rgba(6,182,212,0.35)]">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="rounded-full border border-slate-700/70 bg-slate-900/60 p-1.5 text-slate-400 hover:text-white hover:border-cyan-400 transition-colors"
              aria-label="Collapse quick upload panel"
            >
              <CollapseIcon className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-cyan-200/90">
            Quick try
          </p>
          <p className="mt-2 text-lg font-bold text-white leading-tight">
            Upload photo & apply style instantly
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Open the styling workspace and start a preview without hunting for the upload box.
          </p>
          <button
            type="button"
            onClick={onUpload}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-500 px-4 py-3 text-sm font-semibold text-slate-900 shadow-[0_15px_35px_rgba(14,165,233,0.35)] transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
          >
            <UploadIcon className="w-5 h-5" />
            <span>Upload & apply</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default QuickActionRail;
