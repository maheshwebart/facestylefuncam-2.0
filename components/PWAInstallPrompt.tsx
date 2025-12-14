import React, { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const PWAInstallPrompt: React.FC = () => {
    const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [isVisible, setIsVisible] = useState(false);
    const [hasInstalled, setHasInstalled] = useState(false);

    useEffect(() => {
        const handleBeforeInstallPrompt = (event: Event) => {
            event.preventDefault();
            setDeferredPrompt(event as BeforeInstallPromptEvent);
            setIsVisible(true);
        };

        const handleAppInstalled = () => {
            setHasInstalled(true);
            setIsVisible(false);
            setDeferredPrompt(null);
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        window.addEventListener('appinstalled', handleAppInstalled);

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
            window.removeEventListener('appinstalled', handleAppInstalled);
        };
    }, []);

    const handleInstall = useCallback(async () => {
        if (!deferredPrompt) {
            return;
        }
        setIsVisible(false);
        await deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        setDeferredPrompt(null);
    }, [deferredPrompt]);

    const handleDismiss = useCallback(() => {
        setIsVisible(false);
    }, []);

    if (!isVisible || !deferredPrompt || hasInstalled) {
        return null;
    }

    return (
        <div className="fixed bottom-6 right-6 z-50 w-72 rounded-2xl border border-cyan-500/40 bg-slate-900/90 p-4 shadow-2xl shadow-cyan-500/30 backdrop-blur">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-sm font-semibold text-white">Install FaceStyle.fun</p>
                    <p className="mt-1 text-xs text-slate-300">Add the app to your home screen for 1-tap access and offline previews.</p>
                </div>
                <button
                    type="button"
                    onClick={handleDismiss}
                    className="rounded-full p-1 text-slate-400 transition hover:text-white"
                    aria-label="Close install prompt"
                >
                    ×
                </button>
            </div>
            <button
                type="button"
                onClick={handleInstall}
                className="mt-4 w-full rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-cyan-500/30 transition hover:from-cyan-400 hover:to-sky-400"
            >
                Install app
            </button>
        </div>
    );
};

export default PWAInstallPrompt;
