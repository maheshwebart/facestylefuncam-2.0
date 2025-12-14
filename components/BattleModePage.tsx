import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Trophy, Flame, Zap, Swords, History, UserCircle2 } from 'lucide-react';
import Header from './Header';
import Footer from './Footer';
import { parseCsv } from '../utils/csvParser';
import battleModeCsv from '../data/styles/battle_mode.csv?raw';
import { galleryItems } from '../data/gallery';
import { useAuth } from '../hooks/useAuth';
import { updateScore, subscribeToLeaderboard, getUserRank, LeaderboardEntry } from '../services/battleService';
import CreationHistory from './CreationHistory';
import { HistoryItem } from '../types';

interface BattleStyle {
    id: number | string;
    name: string;
    img: string;
    isPremium: boolean;
    type: string;
}

interface BattleModePageProps {
    onNavigate: (path: string) => void;
}

// Helper to pick random item
const getRandomItem = <T,>(arr: T[]): T | null => arr.length ? arr[Math.floor(Math.random() * arr.length)] : null;

const BattleModePage: React.FC<BattleModePageProps> = ({ onNavigate }) => {
    const { user, loginWithGoogle } = useAuth();
    // Use window.history.state instead of useLocation hook
    const [pageState] = useState<any>(typeof window !== 'undefined' ? window.history.state : {});

    // Data
    const [libraryStyles, setLibraryStyles] = useState<BattleStyle[]>([]);

    // Game State
    const [champion, setChampion] = useState<BattleStyle | null>(null);
    const [challenger, setChallenger] = useState<BattleStyle | null>(null);
    const [nextChallenger, setNextChallenger] = useState<BattleStyle | null>(null);

    // User Stats
    const [streak, setStreak] = useState(0);
    const [rank, setRank] = useState<{ level: number, title: string }>({ level: 1, title: 'Novice' });
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

    // UI State
    const [showHistoryPicker, setShowHistoryPicker] = useState(false);
    const [userFighter, setUserFighter] = useState<BattleStyle | null>(null);
    const [loading, setLoading] = useState(true);

    // Initial Load
    useEffect(() => {
        const rawData = parseCsv(battleModeCsv);
        const parsed: BattleStyle[] = rawData.map((row, index) => ({
            id: Number(row.id) || `csv-${index}`,
            name: row.name,
            img: row.img,
            isPremium: row.isPremium === 'true',
            type: row.type || 'Challenger',
        })).filter(s => s.name && s.img);

        // Map Gallery Items
        const galleryStyles: BattleStyle[] = galleryItems
            .filter(item => item.imageUrl) // Ensure image exists
            .map(item => ({
                id: item.id,
                name: item.title,
                img: item.imageUrl as string,
                isPremium: item.tier !== 'free',
                type: item.category || 'Challenger'
            }));

        setLibraryStyles([...parsed, ...galleryStyles]);

        // Check for deep-linked user image
        const stateImage = pageState?.styledImage;
        if (stateImage) {
            setUserFighter({
                id: `user-${Date.now()}`,
                name: 'My Fighter',
                img: stateImage,
                isPremium: false,
                type: 'You'
            });
        }
    }, [pageState]);

    // Setup Arena
    useEffect(() => {
        if (libraryStyles.length < 2) return;

        // Determine Champion (CPU or Previous Winner)
        if (!champion) {
            setChampion(getRandomItem(libraryStyles));
        }

        // Determine Challenger (User or Random CPU)
        if (userFighter && !challenger) {
            // User enters as Challenger against current Champion
            setChallenger(userFighter);
        } else if (!challenger) {
            // Pick random CPU that isn't the champion
            let cpu: BattleStyle | null = getRandomItem(libraryStyles);
            while (cpu && champion && cpu.id === champion.id) {
                cpu = getRandomItem(libraryStyles);
            }
            setChallenger(cpu);
        }

        setLoading(false);
    }, [libraryStyles, champion, challenger, userFighter]);

    // Leaderboard Subscription
    useEffect(() => {
        const unsubscribe = subscribeToLeaderboard((entries) => {
            setLeaderboard(entries);
        });
        return () => unsubscribe();
    }, []);

    // Fetch User Rank
    useEffect(() => {
        if (user) {
            getUserRank(user.uid).then(data => {
                const currentStreak = data?.currentStreak || 0;
                setStreak(currentStreak);
                // Calculate Rank based on high score
                const highScore = data?.highScore || 0;
                const level = Math.min(10, Math.floor(highScore / 5) + 1); // Level up every 5 wins
                const titles = ['Novice', 'Rookie', 'Fighter', 'Warrior', 'Gladiator', 'Veteran', 'Elite', 'Master', 'Legend', 'Godlike'];
                setRank({ level, title: titles[level - 1] || 'Novice' });
            });
        }
    }, [user, streak]); // Refresh on streak change

    const handleVote = async (winner: BattleStyle) => {
        if (!champion || !challenger) return;
        if (!user) {
            // Prompt login for scoring
            loginWithGoogle();
            return;
        }

        const isChampionWinner = winner.id === champion.id;
        const isUserWinner = userFighter && winner.id === userFighter.id;

        // Visual Feedback
        triggerConfetti(isChampionWinner ? 'right' : 'left');

        // Score Update Logic
        let newStreak = streak;
        if (isUserWinner) {
            setStreak(newStreak);
            await updateScore(user.uid, user.email || 'Anonymous', user.photoURL || undefined, true);
        } else if (userFighter && !isUserWinner) {
            // User lost
            newStreak = 0;
            setStreak(0);
            await updateScore(user.uid, user.email || 'Anonymous', user.photoURL || undefined, false);
        }

        // Prepare Next Round
        // Winner stays as Champion. Loser is replaced.
        setTimeout(() => {
            const nextCpu = getRandomItem(libraryStyles);

            if (isUserWinner) {
                // User becomes/stays Champion, new CPU Challenger
                setChampion(userFighter);
                setChallenger(nextCpu);
                // Reset user fighter slot so they are now the "Champion" state object
                // Actually, simpler: User IS the champion now.
            } else {
                if (isChampionWinner) {
                    // Champion stays, new Challenger (could be User again if they re-select, but for now Auto-CPU)
                    // If user was the challenger and lost, they are out.
                    if (challenger.id === userFighter?.id) {
                        setUserFighter(null); // User is out
                    }
                    setChallenger(nextCpu);
                } else {
                    // Challenger (CPU) won, becomes Champion
                    setChampion(challenger);
                    setChallenger(nextCpu);
                }
            }
        }, 1500);
    };

    const triggerConfetti = (side: 'left' | 'right') => {
        const originX = side === 'left' ? 0.25 : 0.75;
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6, x: originX },
            colors: ['#22d3ee', '#f472b6', '#fbbf24'],
        });
    };

    const handleHistorySelect = (item: HistoryItem) => {
        setUserFighter({
            id: item.id,
            name: 'My Fighter',
            img: item.styledImage,
            isPremium: false,
            type: 'You'
        });
        setShowHistoryPicker(false);
        // Force User into Challenger slot if not already in battle
        setChallenger(null);
    };

    if (loading || !champion || !challenger) {
        return (
            <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
                <Header onNavigate={onNavigate} onTryNow={() => onNavigate('/')} />
                <div className="flex-grow flex items-center justify-center">
                    <p className="text-cyan-400 animate-pulse">Entering Arena...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans overflow-hidden">
            <Header onNavigate={onNavigate} onTryNow={() => onNavigate('/')} />

            {/* Top Bar: Stats & User Control */}
            <div className="w-full bg-slate-900/80 backdrop-blur border-b border-white/10 p-4 sticky top-0 z-40">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">

                    {/* Rank / Streak */}
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                            <Trophy className="w-5 h-5 text-amber-400" />
                            <span className="font-bold text-lg text-white">Streak: {streak}</span>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
                            <Zap className="w-4 h-4 text-cyan-400" />
                            <span className="text-sm font-semibold text-cyan-200">Rank {rank.level}: {rank.title}</span>
                        </div>
                    </div>

                    {/* Action: Pick Fighter */}
                    <div className="flex items-center gap-4">
                        {!user ? (
                            <button onClick={() => loginWithGoogle()} className="text-sm text-cyan-400 hover:text-cyan-300 underline">
                                Login to Save Score
                            </button>
                        ) : (
                            <button
                                onClick={() => setShowHistoryPicker(true)}
                                className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-full font-bold text-sm transition shadow-lg shadow-cyan-500/20"
                            >
                                <History className="w-4 h-4" />
                                {userFighter ? 'Switch Fighter' : 'Select From History'}
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Arena */}
            <main className="flex-grow flex flex-col md:flex-row relative min-h-[600px]">
                {/* Left Side: Challenger */}
                <Section
                    style={challenger}
                    role={challenger.id === userFighter?.id ? "YOU (Challenger)" : "Challenger"}
                    side="left"
                    isUser={challenger.id === userFighter?.id}
                    onVote={() => handleVote(challenger)}
                />

                {/* VS Badge */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none">
                    <div className="relative animate-pulse">
                        <div className="absolute inset-0 bg-cyan-500 blur-xl opacity-50 rounded-full"></div>
                        <div className="w-20 h-20 md:w-24 md:h-24 bg-slate-900 border-4 border-cyan-400 text-white rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(34,211,238,0.4)]">
                            <span className="text-3xl md:text-4xl font-black italic tracking-tighter">VS</span>
                        </div>
                    </div>
                </div>

                {/* Right Side: Champion */}
                <Section
                    style={champion}
                    role={champion.id === userFighter?.id ? "YOU (Champion)" : "reigning Champion"}
                    side="right"
                    isUser={champion.id === userFighter?.id}
                    onVote={() => handleVote(champion)}
                />
            </main>

            {/* Leaderboard Teaser */}
            <div className="bg-slate-900 border-t border-white/10 p-6">
                <div className="max-w-4xl mx-auto">
                    <h3 className="text-xl font-bold text-center mb-6 flex items-center justify-center gap-2">
                        <Trophy className="w-5 h-5 text-amber-500" /> Global Top 10
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {leaderboard.map((entry, i) => (
                            <div key={i} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/5 hover:border-cyan-500/30 transition">
                                <span className="flex items-center gap-3">
                                    <span className={`font-black text-lg w-6 ${i < 3 ? 'text-amber-400' : 'text-slate-500'}`}>#{i + 1}</span>
                                    <span className="text-slate-200 font-medium truncate max-w-[150px]">{entry.userName}</span>
                                </span>
                                <span className="text-cyan-400 font-mono font-bold">{entry.highScore} Wins</span>
                            </div>
                        ))}
                        {leaderboard.length === 0 && (
                            <p className="text-center text-slate-500 col-span-2">No scores recorded yet. Be the first!</p>
                        )}
                    </div>
                </div>
            </div>

            <Footer onNavigate={onNavigate} onTryNow={() => onNavigate('/')} />

            {/* History Modal */}
            {showHistoryPicker && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/95 backdrop-blur-sm overflow-y-auto">
                    <div className="w-full max-w-5xl bg-slate-800 rounded-xl border border-slate-700 shadow-2xl p-6 relative">
                        <button
                            onClick={() => setShowHistoryPicker(false)}
                            className="absolute top-4 right-4 text-slate-400 hover:text-white"
                        >
                            Close
                        </button>
                        <h2 className="text-2xl font-bold text-white mb-2">Select Your Fighter</h2>
                        <p className="text-slate-400 mb-6">Choose a style from your history to enter the arena.</p>

                        <div className="max-h-[70vh] overflow-y-auto">
                            <CreationHistory selectable onSelect={handleHistorySelect} />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const Section: React.FC<{ style: BattleStyle; role: string; side: 'left' | 'right'; isUser: boolean; onVote: () => void }> = ({ style, role, side, isUser, onVote }) => {
    return (
        <div className="flex-1 relative group h-[50vh] md:h-auto md:min-h-[600px] overflow-hidden cursor-pointer" onClick={onVote}>
            <AnimatePresence mode="wait">
                <motion.img
                    key={style.id}
                    src={style.img}
                    alt={style.name}
                    initial={{ opacity: 0, scale: 1.1 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6 }}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
            </AnimatePresence>

            <div className={`absolute inset-0 bg-gradient-to-t ${side === 'left' ? 'from-cyan-900/80' : 'from-rose-900/80'} via-slate-900/20 to-transparent`}></div>

            <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12 flex flex-col items-center md:items-start z-10">
                <div className="mb-2">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest mb-2 ${isUser ? 'bg-amber-500 text-amber-950 shadow-lg shadow-amber-500/50' : (side === 'right' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/50' : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50')}`}>
                        {role}
                    </span>
                    {style.isPremium && !isUser && (
                        <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30 text-[10px] font-bold uppercase">
                            <Zap className="w-3 h-3" /> Premium
                        </span>
                    )}
                </div>

                <motion.h2
                    key={`${style.id}-title`}
                    animate={{ y: 0, opacity: 1 }}
                    className="text-3xl md:text-5xl font-black text-white italic tracking-tight drop-shadow-xl"
                >
                    {style.name}
                </motion.h2>

                <p className="text-slate-200 text-sm mt-1 font-medium bg-black/30 px-2 py-1 rounded">{style.type}</p>

                <button className={`mt-8 px-8 py-4 rounded-full font-black tracking-wider uppercase transition-all transform hover:scale-105 shadow-xl ${side === 'left' ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-900 shadow-cyan-500/30' : 'bg-rose-500 hover:bg-rose-400 text-white shadow-rose-500/30'}`}>
                    Vote {isUser ? 'For ME' : 'This Style'}
                </button>
            </div>
        </div>
    );
};

export default BattleModePage;
