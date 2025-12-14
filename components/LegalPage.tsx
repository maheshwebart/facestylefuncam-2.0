import React from 'react';
import Footer from './Footer';
import { LegalPageConfig, LEGAL_LINKS } from '../pages/legalContent';
import { LogoIcon } from './icons';

interface LegalPageProps {
  page: LegalPageConfig;
  onNavigate: (path: string) => void;
}

const LegalPage: React.FC<LegalPageProps> = ({ page, onNavigate }) => {
  const handleNavigate = (path: string) => {
    onNavigate(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="bg-slate-900 text-slate-200 min-h-screen font-sans flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <button
            onClick={() => handleNavigate('/')}
            className="flex items-center gap-3 text-left text-white hover:text-cyan-400 transition-colors"
          >
            <LogoIcon className="h-9 w-9 flex-shrink-0 drop-shadow-[0_6px_14px_rgba(54,197,229,0.35)]" />
            <div>
              <p className="text-lg font-bold leading-tight">
                FaceStyle<span className="text-cyan-200">.fun</span>
              </p>
              <p className="text-xs font-medium uppercase tracking-[0.32em] text-cyan-200/70">AI hairstyle studio</p>
            </div>
          </button>
          <button
            onClick={() => handleNavigate('/')}
            className="text-sm font-semibold text-cyan-400 hover:text-cyan-300"
          >
            Back to App
          </button>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 flex-grow max-w-4xl w-full">
        <article className="bg-slate-900/60 border border-slate-800 rounded-2xl shadow-xl p-8 space-y-10">
          <header className="space-y-3">
            <p className="text-sm uppercase tracking-widest text-cyan-300">{page.title}</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-white">{page.title}</h1>
            <p className="text-sm text-slate-400">Last updated: {page.updated}</p>
            {page.intro.map((paragraph, index) => (
              <p key={index} className="text-slate-300 leading-relaxed">
                {paragraph}
              </p>
            ))}
          </header>

          {page.sections.map((section, sectionIndex) => (
            <section key={section.heading} className="space-y-4">
              <h2 className="text-xl font-semibold text-white">{section.heading}</h2>
              {section.paragraphs?.map((paragraph, paragraphIndex) => (
                <p key={paragraphIndex} className="text-slate-300 leading-relaxed">
                  {paragraph}
                </p>
              ))}
              {section.list && (
                <ul className="list-disc list-inside space-y-2 text-slate-300">
                  {section.list.map((item, itemIndex) => (
                    <li key={itemIndex}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </article>

        <nav className="mt-12 bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Looking for something else?</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {LEGAL_LINKS.map((link) => (
              <button
                key={link.path}
                onClick={() => handleNavigate(link.path)}
                className={`text-left px-4 py-3 rounded-lg border border-slate-700 hover:border-cyan-500 hover:text-cyan-300 transition-colors ${
                  link.path === page.slug ? 'border-cyan-500 text-cyan-300' : 'text-slate-300'
                }`}
              >
                {link.label}
              </button>
            ))}
          </div>
        </nav>
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
};

export default LegalPage;
