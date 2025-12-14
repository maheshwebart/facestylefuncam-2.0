import React from 'react';
import Header from './Header';
import Footer from './Footer';

interface ThankYouPageProps {
  onNavigate: (path: string) => void;
}

const ThankYouPage: React.FC<ThankYouPageProps> = ({ onNavigate }) => {
  const handleGoBack = () => onNavigate('/');

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white flex flex-col">
      <Header onNavigate={onNavigate} onTryNow={handleGoBack} />
      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-2xl text-center space-y-8 bg-white/5 border border-white/10 rounded-3xl shadow-[0_25px_65px_rgba(15,23,42,0.85)] px-8 py-12">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-300">
            <svg
              viewBox="0 0 24 24"
              className="h-12 w-12"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <div className="space-y-4">
            <h1 className="text-4xl font-bold tracking-tight">Payment confirmed!</h1>
            <p className="text-lg text-slate-300">
              Your payment went through and fresh credits are ready in your FaceStyle account. Jump back in to keep styling
              with the newest looks.
            </p>
          </div>
          <button
            type="button"
            onClick={handleGoBack}
            className="inline-flex items-center justify-center rounded-full bg-cyan-400 text-slate-900 font-semibold text-lg px-10 py-4 shadow-[0_20px_45px_rgba(34,211,238,0.35)] hover:bg-cyan-300 transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan-200"
          >
            Go back to styling
          </button>
          <p className="text-sm text-slate-400">
            Need help?{' '}
            <button
              type="button"
              className="text-cyan-300 hover:text-cyan-200 underline decoration-dotted"
              onClick={() => onNavigate('/contact')}
            >
              Contact support
            </button>
          </p>
        </div>
      </main>
      <Footer onNavigate={onNavigate} onTryNow={handleGoBack} />
    </div>
  );
};

export default ThankYouPage;

