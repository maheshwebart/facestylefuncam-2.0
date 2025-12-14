import React, { useEffect, useMemo, useState } from 'react';
import Header from './Header';
import Footer from './Footer';
import { createPhotoToVideo } from '../services/grokVideoService';
import { STYLES_CONFIG } from '../styles';
import { Style } from '../types';
import { useAppState } from '../hooks/useAppState';
import { hasAccessToTier } from '../utils/tierAccess';
import { LockIcon } from './icons';

interface PhotoToVideoPageProps {
  onNavigate: (path: string) => void;
}

const LOCAL_KEY = 'grokVideoSettings';

type StoredSettings = {
  apiKey?: string;
  baseUrl?: string;
};

const loadSettings = (): StoredSettings => {
  if (typeof window === 'undefined') {
    return {};
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as StoredSettings) : {};
  } catch {
    return {};
  }
};

const saveSettings = (settings: StoredSettings) => {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
};

const PhotoToVideoPage: React.FC<PhotoToVideoPageProps> = ({ onNavigate }) => {
  const { membershipTier } = useAppState();
  const [apiKey, setApiKey] = useState<string>(loadSettings().apiKey ?? '');
  const [baseUrl, setBaseUrl] = useState<string>(loadSettings().baseUrl ?? '');
  const [prompt, setPrompt] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<Style | null>(null);

  const durationSeconds = 6;

  useEffect(() => {
    saveSettings({ apiKey, baseUrl });
  }, [apiKey, baseUrl]);

  const endpointLabel = useMemo(() => baseUrl || 'Default Grok endpoint', [baseUrl]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0] ?? null;
    setFile(next);
    setVideoUrl(null);
    setJobId(null);
  };

  const handleSubmit = async () => {
    if (!file) {
      setError('Please choose an image.');
      return;
    }
    setIsSubmitting(true);
    setError(null);

    let finalPrompt = prompt.trim();
    if (selectedStyle) {
      finalPrompt = finalPrompt ? `${finalPrompt}, ${selectedStyle.prompt}` : selectedStyle.prompt;
    }

    try {
      const result = await createPhotoToVideo({
        imageFile: file,
        prompt: finalPrompt,
        apiKey,
        baseUrl: baseUrl || undefined,
        durationSeconds,
      });
      setVideoUrl(result.videoUrl || null);
      setJobId(result.jobId ?? null);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Could not create video.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const categories = useMemo(() => Object.entries(STYLES_CONFIG), []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Header onNavigate={onNavigate} onTryNow={() => onNavigate('/')} />
      <main className="container mx-auto px-6 py-10 flex-1 space-y-8">
        <div className="rounded-3xl border border-cyan-500/30 bg-slate-900/80 p-6 sm:p-8 shadow-2xl shadow-cyan-500/20 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-cyan-300">Grok Video</p>
            <h1 className="text-3xl font-bold text-white">Photo to 6s Video</h1>
            <p className="text-sm text-slate-300">
              Upload a photo, apply a style, and let Grok generate a 6-second clip.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Left Column: Settings & Upload */}
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-2 text-sm">
                  <span className="text-slate-200 font-semibold">Grok API Key</span>
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="sk-..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                  <span className="text-xs text-slate-500">Stored locally.</span>
                </label>
                <label className="flex flex-col gap-2 text-sm">
                  <span className="text-slate-200 font-semibold">API Endpoint (optional)</span>
                  <input
                    type="text"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="http://localhost:8787/video"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                  <span className="text-xs text-slate-500">Leave blank to use the default proxy (localhost:8787).</span>
                </label>
              </div>

              <label className="flex flex-col gap-2 text-sm">
                <span className="text-slate-200 font-semibold">Upload photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="w-full text-sm text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-cyan-500/10 file:text-cyan-300 hover:file:bg-cyan-500/20"
                />
              </label>

              <label className="flex flex-col gap-2 text-sm">
                <span className="text-slate-200 font-semibold">Custom Prompt (optional)</span>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the motion or vibe you want..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 min-h-[80px]"
                />
              </label>
            </div>

            {/* Right Column: Style Selection */}
            <div className="space-y-4 rounded-2xl bg-slate-800/30 p-4 border border-slate-700/50">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-200">
                  {selectedCategory ? STYLES_CONFIG[selectedCategory]?.title : 'Apply a Style Preset'}
                </h3>
                {selectedCategory && (
                  <button
                    onClick={() => {
                      setSelectedCategory(null);
                      setSelectedStyle(null);
                    }}
                    className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                  >
                    Change Category
                  </button>
                )}
              </div>

              {!selectedCategory ? (
                <div className="flex flex-wrap gap-2">
                  {categories.map(([key, config]) => (
                    <button
                      key={key}
                      onClick={() => setSelectedCategory(key)}
                      className="px-3 py-1.5 rounded-full text-xs font-medium bg-slate-700 text-slate-300 hover:bg-slate-600 transition-colors"
                    >
                      {config.title}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2 max-h-[300px] overflow-y-auto custom-scrollbar">
                    {STYLES_CONFIG[selectedCategory]?.styles.map((style) => {
                      const isLocked = !hasAccessToTier(membershipTier, style.tier);
                      const isSelected = selectedStyle?.id === style.id;
                      return (
                        <button
                          key={style.id}
                          onClick={() => {
                            if (isLocked) return;
                            setSelectedStyle(isSelected ? null : style);
                          }}
                          disabled={isLocked}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all flex items-center gap-2 ${isSelected
                              ? 'bg-cyan-500 text-slate-900 border-cyan-500'
                              : isLocked
                                ? 'bg-slate-800/50 text-slate-500 border-slate-700 cursor-not-allowed opacity-60'
                                : 'bg-slate-700 text-slate-300 border-transparent hover:bg-slate-600'
                            }`}
                          title={isLocked ? `Requires ${style.tier} plan` : style.name}
                        >
                          {style.name}
                          {isLocked && <LockIcon className="w-3 h-3" />}
                        </button>
                      );
                    })}
                  </div>
                  {selectedStyle && (
                    <div className="text-xs text-cyan-200 bg-cyan-900/20 p-2 rounded-lg border border-cyan-500/20 animate-in fade-in slide-in-from-top-1 duration-200">
                      Selected: <span className="font-semibold">{selectedStyle.name}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 pt-4 border-t border-slate-800">
            <span className="rounded-full bg-cyan-500/10 px-3 py-1 font-semibold text-cyan-200">6s duration</span>
            <span className="rounded-full bg-slate-800/70 px-3 py-1 font-semibold text-slate-200">{endpointLabel}</span>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="rounded-full bg-cyan-500 px-8 py-3 text-sm font-bold text-slate-900 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60 shadow-lg shadow-cyan-500/20"
            >
              {isSubmitting ? 'Generating...' : 'Generate Video'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="rounded-full border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-400"
            >
              Back to Studio
            </button>
          </div>

          {error && <p className="text-sm text-rose-300 bg-rose-900/20 p-3 rounded-xl border border-rose-500/20">{error}</p>}

          {videoUrl && (
            <div className="mt-6 space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-200">Video Result</p>
                <a
                  href={videoUrl}
                  download
                  className="text-xs text-cyan-400 hover:text-cyan-300 font-medium"
                >
                  Download
                </a>
              </div>
              <video
                src={videoUrl}
                controls
                autoPlay
                loop
                className="w-full rounded-2xl border border-slate-700 bg-black shadow-2xl"
              />
              {jobId && <p className="text-xs text-slate-500 font-mono">Job ID: {jobId}</p>}
            </div>
          )}
        </div>
      </main>
      <Footer onNavigate={onNavigate} onTryNow={() => onNavigate('/')} />
    </div>
  );
};

export default PhotoToVideoPage;
