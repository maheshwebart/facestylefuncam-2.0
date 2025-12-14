import React, { useMemo } from 'react';
import { TEXT_STYLE_PRESETS, type TextStylePreset } from '../data/textStylePresets';

interface TextOverlayControlsProps {
  text: string;
  onTextChange: (value: string) => void;
  selectedPresetId: string;
  onPresetSelect: (presetId: string) => void;
  fontSize: number;
  onFontSizeChange: (value: number) => void;
  color: string;
  onColorChange: (value: string) => void;
  presets?: TextStylePreset[];
}

const TextOverlayControls: React.FC<TextOverlayControlsProps> = ({
  text,
  onTextChange,
  selectedPresetId,
  onPresetSelect,
  fontSize,
  onFontSizeChange,
  color,
  onColorChange,
  presets = TEXT_STYLE_PRESETS,
}) => {
  const groupedPresets = useMemo(() => {
    const grouped = new Map<TextStylePreset['category'], TextStylePreset[]>();
    presets.forEach((preset) => {
      const current = grouped.get(preset.category) ?? [];
      current.push(preset);
      grouped.set(preset.category, current);
    });
    return Array.from(grouped.entries());
  }, [presets]);

  const sampleText = text.trim() || 'Your text here';
  const tidyText = (value: string) => value.replace(/\s+/g, ' ').trim();

  const polishText = () => {
    const cleaned = tidyText(text);
    if (!cleaned) {
      return;
    }
    const first = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    const withPunctuation = /[.!?]$/.test(first) ? first : `${first}.`;
    onTextChange(withPunctuation);
  };

  const shortenText = () => {
    const cleaned = tidyText(text);
    if (!cleaned) {
      return;
    }
    const limit = 68;
    if (cleaned.length <= limit) {
      onTextChange(cleaned);
      return;
    }
    const shortened = `${cleaned.slice(0, limit - 3).trimEnd()}...`;
    onTextChange(shortened);
  };

  const headlineText = () => {
    const cleaned = tidyText(text);
    if (!cleaned) {
      return;
    }
    const headline = cleaned
      .split(' ')
      .map((word) => (word ? word[0].toUpperCase() + word.slice(1).toLowerCase() : ''))
      .join(' ')
      .trim();
    onTextChange(headline);
  };

  const tagText = () => {
    const cleaned = tidyText(text) || 'New hair, new energy';
    const tags = ['hair', 'style', 'facestyle'];
    const existingTags = new Set<string>();
    const words = cleaned.split(' ').filter(Boolean);
    const baseWords = words.filter((word) => {
      if (word.startsWith('#')) {
        existingTags.add(word.slice(1).toLowerCase());
        return false;
      }
      return true;
    });
    const missingTags = tags.filter((tag) => !existingTags.has(tag.toLowerCase()));
    const withTags = `${baseWords.join(' ')} ${missingTags.map((tag) => `#${tag}`).join(' ')}`.trim();
    onTextChange(withTags);
  };

  const suggestedCaptions = [
    'Soft layers, weekend ready',
    'Fresh fringe with extra shine',
    'Clean fade, camera ready',
    'Wave pop with natural volume',
  ];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-100">Overlay text</p>
          <p className="text-[10px] text-slate-400">Same text, different visual. Type a caption, then click a preset to restyle it.</p>
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-cyan-200/80">Caption overlay</span>
      </div>

      <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3 shadow-inner shadow-black/30">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Caption text</span>
          <span>{text.length}/120</span>
        </div>
        <textarea
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          maxLength={120}
          rows={2}
          placeholder="Add a caption to stamp onto the styled image"
          className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
        />
        <div className="flex flex-wrap gap-2">
          {suggestedCaptions.map((caption) => (
            <button
              key={caption}
              type="button"
              onClick={() => onTextChange(caption)}
              className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold text-cyan-100 hover:border-cyan-400 hover:text-white transition-colors"
            >
              {caption}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onTextChange('')}
            disabled={!text}
            className="ml-auto rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-rose-300 hover:text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            Clear
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          <button
            type="button"
            onClick={polishText}
            className="group rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-left text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!text.trim()}
          >
            <span className="block">Polish</span>
            <span className="block text-[10px] font-normal text-slate-400 group-hover:text-cyan-100">Fix casing & spacing</span>
          </button>
          <button
            type="button"
            onClick={shortenText}
            className="group rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-left text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!text.trim()}
          >
            <span className="block">Shorten</span>
            <span className="block text-[10px] font-normal text-slate-400 group-hover:text-cyan-100">Keep it punchy</span>
          </button>
          <button
            type="button"
            onClick={headlineText}
            className="group rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-left text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!text.trim()}
          >
            <span className="block">Headline</span>
            <span className="block text-[10px] font-normal text-slate-400 group-hover:text-cyan-100">Title-case for posters</span>
          </button>
          <button
            type="button"
            onClick={tagText}
            className="group rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-left text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors"
          >
            <span className="block">Add tags</span>
            <span className="block text-[10px] font-normal text-slate-400 group-hover:text-cyan-100">#hair #style #facestyle</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-[11px] text-slate-200">
          <span className="font-semibold text-slate-200">Font size</span>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={14}
              max={64}
              step={1}
              value={fontSize}
              onChange={(e) => onFontSizeChange(Number(e.target.value))}
              className="w-32 accent-cyan-400"
            />
            <span className="w-10 text-right text-[10px] text-slate-300">{fontSize}px</span>
          </div>
        </label>
        <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-[11px] text-slate-200">
          <span className="font-semibold text-slate-200">Text color</span>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={color}
              onChange={(e) => onColorChange(e.target.value)}
              className="h-8 w-8 cursor-pointer rounded border border-slate-600 bg-slate-800 p-1"
              aria-label="Pick overlay text color"
            />
            <span className="text-[10px] text-slate-300 uppercase tracking-wide">{color.toUpperCase()}</span>
          </div>
        </label>
      </div>

      <div className="space-y-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-slate-400">Text style presets</p>
        <div className="space-y-2">
          {groupedPresets.map(([category, presetsInCategory]) => (
            <div key={category} className="space-y-2">
              <p className="text-[11px] font-semibold text-slate-300">{category}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {presetsInCategory.map((preset) => {
                  const isActive = preset.id === selectedPresetId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onPresetSelect(preset.id)}
                      className={`group rounded-xl border px-3 py-2.5 text-left transition hover:border-cyan-400/70 hover:bg-slate-800/70 ${
                        isActive
                          ? 'border-cyan-400 bg-slate-800/70 shadow-[0_0_0_1px_rgba(34,211,238,0.35)]'
                          : 'border-slate-700 bg-slate-900/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-200/90">{category}</span>
                        {isActive && (
                          <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-100">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[10px] text-slate-400 leading-snug">{preset.description}</p>
                      <div className="mt-2 rounded-lg bg-slate-900/40 px-3 py-2 shadow-inner shadow-black/20">
                        <span
                          style={{
                            ...preset.css,
                            display: 'inline-block',
                            fontSize: 'clamp(14px, 2.2vw, 22px)',
                            lineHeight: 1.2,
                            textAlign: 'center',
                            maxWidth: '100%',
                            wordBreak: 'break-word',
                          }}
                        >
                          {sampleText}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TextOverlayControls;
