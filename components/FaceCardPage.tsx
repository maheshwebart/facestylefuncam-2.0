import React, { useMemo, useState } from 'react';
import { Sparkles, Type, Image as ImageIcon, Download, Share2, RefreshCw, ArrowRight } from 'lucide-react';
import Header from './Header';
import Footer from './Footer';
import { useAppState } from '../hooks/useAppState';
import { EMOTIONS, EmotionConfig, generateFaceCardImage } from '../services/nanaBananaClient';

interface FaceCardPageProps {
  onNavigate: (path: string) => void;
}



const FaceCardPage: React.FC<FaceCardPageProps> = ({ onNavigate }) => {
  const { faceCardSource, setFaceCardSource, setNotification } = useAppState();
  const baseImage = faceCardSource?.imageUrl ?? null;

  // State
  const [selectedVibe, setSelectedVibe] = useState<EmotionConfig>(EMOTIONS[0]);
  const [customMessage, setCustomMessage] = useState('');
  const [generatedCard, setGeneratedCard] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!baseImage) return;
    setIsGenerating(true);
    setError(null);
    setGeneratedCard(null); // Clear previous

    try {
      const result = await generateFaceCardImage({
        emotionId: selectedVibe.id,
        baseImageUrl: baseImage,
        userText: customMessage,
        styleHint: `Create a premium greeting card. Vibe: ${selectedVibe.label}. Typography: Bold, artistic, 3D or hand-written style. Posture: Relaxed, candid, appropriate for the occasion. Background: High quality, thematic.`,
      });
      setGeneratedCard(result.cardImageUrl);
      setNotification({ message: 'Card generated!', type: 'success' });
    } catch (err) {
      console.error(err);
      setError('Generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadCard = () => {
    if (!generatedCard) return;
    const link = document.createElement('a');
    link.href = generatedCard;
    link.download = `FaceStyle-Card-${Date.now()}.png`;
    link.click();
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white font-sans selection:bg-cyan-500/30">
      <Header onNavigate={onNavigate} onTryNow={() => onNavigate('/')} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-12 gap-12">

          {/* Left Panel: Controls */}
          <div className="lg:col-span-4 space-y-8">
            <div>
              <h1 className="text-4xl font-black tracking-tight bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent mb-2">
                Face Card.
              </h1>
              <p className="text-slate-400 text-lg">Turn your look into a moment.</p>
            </div>

            {/* Input Section */}
            <div className="space-y-6 bg-slate-900/50 p-6 rounded-3xl border border-white/5 backdrop-blur-sm">

              {/* Vibe Selector */}
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-bold text-slate-300 uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-amber-400" /> Choose Vibe
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {EMOTIONS.slice(0, 8).map((vibe) => (
                    <button
                      key={vibe.id}
                      onClick={() => setSelectedVibe(vibe)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 border ${selectedVibe.id === vibe.id
                        ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                        : 'bg-slate-800/50 border-white/5 text-slate-400 hover:bg-slate-800 hover:text-white'
                        }`}
                    >
                      <span>{vibe.emoji}</span> {vibe.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message Input */}
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-bold text-slate-300 uppercase tracking-wider">
                  <Type className="w-4 h-4 text-pink-400" /> Custom Message
                </label>
                <textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="Happy Birthday! / Congrats! / Miss you..."
                  className="w-full bg-slate-950/50 border border-white/10 rounded-xl p-3 text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all resize-none h-24"
                />
              </div>

              {/* Action */}
              <button
                onClick={handleGenerate}
                disabled={!baseImage || isGenerating}
                className="w-full group relative overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 p-[1px] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="absolute inset-[-1000%] animate-[spin_2s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#E2E8F0_0%,#312E81_50%,#E2E8F0_100%)] opacity-0 group-hover:opacity-100 transition-opacity" />
                <span className="relative flex items-center justify-center gap-2 w-full bg-slate-950 text-white rounded-2xl px-6 py-4 font-bold text-lg transition-transform active:scale-[0.98]">
                  {isGenerating ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" /> Designing...
                    </>
                  ) : (
                    <>
                      Generate Card <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </span>
              </button>

              {error && (
                <p className="text-red-400 text-sm text-center bg-red-500/10 p-2 rounded-lg">{error}</p>
              )}
            </div>
          </div>

          {/* Right Panel: Preview */}
          <div className="lg:col-span-8 flex flex-col items-center justify-center min-h-[600px] bg-slate-900/30 rounded-[40px] border border-white/5 relative overflow-hidden">
            {/* Background Decor */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(6,182,212,0.1),transparent_70%)]" />

            <div className="relative z-10 p-8 w-full max-w-2xl">
              {generatedCard ? (
                <div className="space-y-6 animate-in fade-in zoom-in duration-500">
                  <div className="relative group">
                    <img
                      src={generatedCard}
                      alt="Generated Face Card"
                      className="w-full h-auto rounded-xl shadow-2xl shadow-cyan-500/20 border border-white/10"
                    />
                    <div className="absolute inset-0 flex items-center justify-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 rounded-xl backdrop-blur-sm">
                      <button
                        onClick={downloadCard}
                        className="p-3 bg-white text-black rounded-full hover:scale-110 transition-transform"
                        title="Download"
                      >
                        <Download className="w-6 h-6" />
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-center">
                    <button onClick={() => setGeneratedCard(null)} className="text-slate-400 hover:text-white text-sm flex items-center gap-1">
                      <RefreshCw className="w-3 h-3" /> Create another
                    </button>
                  </div>
                </div>
              ) : baseImage ? (
                <div className="text-center space-y-6 opacity-60">
                  <div className="relative w-64 h-80 mx-auto rounded-2xl overflow-hidden border-2 border-dashed border-slate-600 bg-slate-800/50 flex flex-col items-center justify-center">
                    <img src={baseImage} className="absolute inset-0 w-full h-full object-cover opacity-50 blur-[2px]" />
                    <div className="relative z-10 p-6 bg-black/40 backdrop-blur rounded-xl">
                      <ImageIcon className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                      <p className="font-medium text-slate-200">Source Image Ready</p>
                    </div>
                  </div>
                  <p className="text-slate-400">Select a vibe and click Generate to style your card.</p>
                </div>
              ) : (
                <div className="text-center py-20 px-6 border-2 border-dashed border-slate-700/50 rounded-3xl bg-slate-900/50">
                  <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
                    <ImageIcon className="w-10 h-10 text-slate-500" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">No Image Selected</h3>
                  <p className="text-slate-400 mb-8 max-w-sm mx-auto">
                    Please go back to the Studio to generate a style first, then bring it here to create a card.
                  </p>
                  <button
                    onClick={() => onNavigate('/')}
                    className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-full font-bold transition-colors"
                  >
                    Go to Studio
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>
      </main>
      <Footer onNavigate={onNavigate} onTryNow={() => onNavigate('/')} />
    </div>
  );
};

export default FaceCardPage;
