import React from 'react';

const ApiKeyModal: React.FC = () => {
  return (
    <div className="fixed inset-0 bg-slate-900 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-2xl shadow-xl w-full max-w-2xl transform transition-all p-8 border border-yellow-500/50">
        <h2 className="text-3xl font-bold text-yellow-300 mb-4">Configuration Needed</h2>
        <div className="space-y-4 text-slate-300">
          <p>
            Welcome to FaceStyler AI! To get started, you need to connect the app to Google's AI services.
          </p>
          {/* Fix: Updated instructions to reference API_KEY as per coding guidelines. */}
          <p>
            For security, this app requires you to add your Google AI API key as an <strong className="text-white">environment variable</strong> named <code className="text-cyan-300">API_KEY</code> in your hosting provider's settings (e.g., Netlify, Vercel).
          </p>
           <p className="text-sm text-slate-400">
            For local development, you may need to use a development server (like Vite or the one included with Create React App) that can load <code className="text-slate-300">.env</code> files or otherwise set environment variables.
          </p>
          <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700">
            <label className="font-semibold text-slate-400">Variable Name</label>
            {/* Fix: Changed variable name display to API_KEY. */}
            <div className="font-mono text-cyan-300 bg-slate-700/50 p-2 rounded mt-1">API_KEY</div>
            <label className="font-semibold text-slate-400 mt-3 block">Variable Value</label>
            <div className="font-mono text-cyan-300 bg-slate-700/50 p-2 rounded mt-1">your_google_ai_api_key_here</div>
          </div>
          <p>
            After adding the environment variable, you must <strong className="text-white">re-deploy your application</strong> for the change to take effect.
          </p>
          <a
            href="https://ai.google.dev/gemini-api/docs/api-key"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-2 text-cyan-400 hover:underline font-semibold"
          >
            How to get a Google AI API key &rarr;
          </a>
        </div>
      </div>
    </div>
  );
};

export default ApiKeyModal;