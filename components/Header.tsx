import React, { useEffect, useState } from 'react';
import { useAppState } from '../hooks/useAppState';
import { useAuth } from '../hooks/useAuth';
import LoginModal from './LoginModal';
import RegisterModal from './RegisterModal';
import CreditModal from './CreditModal';
import AdminSettingsModal from './AdminSettingsModal';
import { LogoIcon, CreditIcon, CrownIcon } from './icons';
import { getDiscordInviteUrl } from '../utils/communityLinks';
import { PricingTier } from '../types';

interface HeaderProps {
    onNavigate?: (path: string) => void;
    onTryNow?: () => void;
}

const MEMBERSHIP_BADGE_STYLES: Record<PricingTier, { label: string; className: string; iconColor: string }> = {
    starter: {
        label: 'Starter',
        className: 'bg-slate-800/70 border border-cyan-400/40 text-cyan-200',
        iconColor: 'text-cyan-200',
    },
    pro: {
        label: 'Pro',
        className: 'bg-gradient-to-r from-sky-500/15 to-slate-800/80 border border-sky-400/50 text-sky-100',
        iconColor: 'text-sky-100',
    },
    elite: {
        label: 'Elite',
        className: 'bg-gradient-to-r from-amber-400/20 via-amber-500/10 to-slate-900 border border-amber-400/60 text-amber-100',
        iconColor: 'text-amber-200',
    },
};

const discordUrl = getDiscordInviteUrl();

const Header: React.FC<HeaderProps> = ({ onNavigate, onTryNow }) => {
    const { credits, siteSettings, membershipTier } = useAppState();
    const { user, logout, loading } = useAuth();
    const [modal, setModal] = useState<'login' | 'register' | 'credits' | 'admin' | null>(null);
    const [creditModalOrigin, setCreditModalOrigin] = useState<'default' | 'depleted' | 'guest'>('default');
    const membershipBadge = MEMBERSHIP_BADGE_STYLES[membershipTier];

    const openLogin = () => setModal('login');
    const openRegister = () => setModal('register');
    const closeModal = () => {
        setModal(null);
        setCreditModalOrigin('default');
    };

    useEffect(() => {
        const handleOpenLogin = () => setModal('login');
        const handleOpenRegister = () => setModal('register');
        const handleOpenCredits = (event: Event) => {
            const customEvent = event as CustomEvent<{ origin?: 'default' | 'depleted' | 'guest' }>;
            const origin = customEvent.detail?.origin ?? 'depleted';
            setCreditModalOrigin(origin);
            setModal('credits');
        };

        window.addEventListener('facestyle:open-login', handleOpenLogin);
        window.addEventListener('facestyle:open-register', handleOpenRegister);
        window.addEventListener('facestyle:open-credit-modal', handleOpenCredits);

        return () => {
            window.removeEventListener('facestyle:open-login', handleOpenLogin);
            window.removeEventListener('facestyle:open-register', handleOpenRegister);
            window.removeEventListener('facestyle:open-credit-modal', handleOpenCredits);
        };
    }, []);

    const handleNavigate = (path: string) => {
        if (onNavigate) {
            onNavigate(path);
        } else {
            window.location.href = path;
        }
    };

    const handleTryNow = () => {
        if (onTryNow) {
            onTryNow();
        } else {
            handleNavigate('/');
        }
    };

    return (
        <>
            <header className="bg-slate-900/50 backdrop-blur-lg sticky top-0 z-40 border-b border-slate-800">
                <div className="container mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-3 md:gap-6">
                    <div className="flex items-center space-x-3">
                        <LogoIcon className="h-10 w-10 flex-shrink-0 drop-shadow-[0_6px_14px_rgba(54,197,229,0.35)]" />
                        <div className="flex flex-col">
                            <div className="flex items-center space-x-2">
                                <div className="flex items-baseline space-x-1">
                                    <span className="text-2xl font-bold text-white tracking-tight">FaceStyle</span>
                                    <span className="text-2xl font-bold text-cyan-200 tracking-tight">.fun</span>
                                </div>
                                {siteSettings.siteMode === 'beta' && (
                                    <span className="self-start rounded-full bg-yellow-400/90 text-yellow-900 text-[10px] font-bold px-2 py-0.5 leading-tight shadow-sm shadow-yellow-500/30">
                                        BETA
                                    </span>
                                )}
                            </div>
                            <p className="text-xs font-medium uppercase tracking-[0.35em] text-cyan-200/70">
                                AI hairstyle preview app
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-center md:justify-end gap-3 text-sm font-semibold">
                        <div className={`hidden sm:flex flex-col rounded-2xl px-3 py-2 text-left shadow-[0_8px_25px_rgba(13,148,136,0.25)] ${membershipBadge.className}`}>
                            <span className="text-[10px] uppercase tracking-[0.4em] opacity-60">Membership</span>
                            <span className="mt-1 flex items-center gap-1.5 text-sm font-bold tracking-wide">
                                <CrownIcon className={`h-4 w-4 drop-shadow ${membershipBadge.iconColor}`} />
                                {membershipBadge.label}
                            </span>
                        </div>
                        <button
                            onClick={handleTryNow}
                            className="px-4 py-2 rounded-full bg-cyan-500 text-slate-900 font-semibold hover:bg-cyan-400 transition-colors"
                        >
                            Try Now
                        </button>
                        <button onClick={() => handleNavigate('/packages')} className="text-slate-300 hover:text-cyan-400 transition-colors">
                            Pricing
                        </button>
                        <button onClick={() => handleNavigate('/battle-mode')} className="text-slate-300 hover:text-cyan-400 transition-colors">
                            Battle
                        </button>
                        <button onClick={() => handleNavigate('/face-card')} className="text-slate-300 hover:text-cyan-400 transition-colors">
                            Face Card
                        </button>
                        <button onClick={() => handleNavigate('/gallery')} className="text-slate-300 hover:text-cyan-400 transition-colors">Gallery</button>
                        <button onClick={() => handleNavigate('/blog')} className="text-slate-300 hover:text-cyan-400 transition-colors">Blog</button>

                        <div className="relative group">
                            <button className="flex items-center gap-2 text-slate-300 hover:text-cyan-300 transition-colors">
                                Learn
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-slate-800 to-slate-900 ring-1 ring-cyan-400/40 shadow-[0_0_10px_rgba(34,211,238,0.25)]">
                                    <svg
                                        className="h-3 w-3 text-cyan-300 transition-transform duration-200 group-hover:translate-y-0.5"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.4"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <path d="M6 9l6 6 6-6" />
                                    </svg>
                                </span>
                            </button>
                            <div className="invisible absolute right-0 mt-2 w-44 rounded-lg border border-slate-700 bg-slate-900/95 shadow-lg opacity-0 transition group-hover:visible group-hover:opacity-100">
                                <button onClick={() => handleNavigate('/style-tips')} className="block w-full text-left px-4 py-2 text-slate-200 hover:bg-slate-800">Style Tips</button>
                                <button onClick={() => handleNavigate('/how-to-use')} className="block w-full text-left px-4 py-2 text-slate-200 hover:bg-slate-800">How to Use</button>
                                <button onClick={() => handleNavigate('/about')} className="block w-full text-left px-4 py-2 text-slate-200 hover:bg-slate-800">About</button>
                                <button onClick={() => handleNavigate('/contact')} className="block w-full text-left px-4 py-2 text-slate-200 hover:bg-slate-800">Contact</button>
                            </div>
                        </div>
                        <a href={discordUrl} target="_blank" rel="noopener noreferrer" className="text-slate-300 hover:text-indigo-300 transition-colors">Community</a>
                        <button
                            onClick={() => {
                                setCreditModalOrigin('default');
                                setModal('credits');
                            }}
                            className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 transition-colors px-4 py-2 rounded-lg"
                        >
                            <CreditIcon className="w-6 h-6 text-yellow-400" />
                            <span className="font-bold text-lg text-white">{credits}</span>
                        </button>
                        {loading ? (
                            <div className="w-24 h-10 bg-slate-700 rounded-lg animate-pulse"></div>
                        ) : user ? (
                            <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 sm:gap-3">
                                {user.isAdmin && (
                                    <button onClick={() => setModal('admin')} className="text-slate-300 hover:text-white font-semibold transition-colors">Admin</button>
                                )}
                                <span className="text-slate-400 hidden sm:block">{user.email}</span>
                                <button onClick={logout} className="text-slate-300 hover:text-white font-semibold transition-colors">Logout</button>
                            </div>
                        ) : (
                            <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 sm:gap-3">
                                <button onClick={openLogin} className="text-slate-300 hover:text-white font-semibold transition-colors">Login</button>
                                <button onClick={openRegister} className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 rounded-lg font-semibold transition-colors">Register</button>
                            </div>
                        )}
                    </div>
                </div>
            </header>
            {modal === 'login' && <LoginModal onClose={closeModal} onSwitchToRegister={() => setModal('register')} />}
            {modal === 'register' && <RegisterModal onClose={closeModal} onSwitchToLogin={() => setModal('login')} />}
            {modal === 'credits' && <CreditModal onClose={closeModal} origin={creditModalOrigin} />}
            {modal === 'admin' && user?.isAdmin && <AdminSettingsModal onClose={closeModal} />}
        </>
    );
};

export default Header;
