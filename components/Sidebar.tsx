import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useAppState } from '../hooks/useAppState';
import { Style } from '../types';
import { STYLES_CONFIG } from '../styles';
import { UploadIcon, LockIcon } from './icons';
import { hasAccessToTier, getMaxStyleLayersForTier, isStyleLayerLimitUnlimited } from '../utils/tierAccess';
import { db } from '../firebase';
import firebase from 'firebase/compat/app';

interface SidebarProps {
    selectedStyles: Style[];
    selectedSticker: Style | null;
    onStyleSelect: (style: Style) => void;
    onStickerSelect: (style: Style) => void;
    customPrompt: string;
    onCustomPromptChange: (prompt: string) => void;
    gender: 'female' | 'male';
    onGenderChange: (gender: 'female' | 'male') => void;
    referenceStyleImage: string | null;
    onReferenceStyleUpload: (dataUrl: string | null) => void;
    onApplyStyles?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
    selectedStyles,
    selectedSticker,
    onStyleSelect,
    onStickerSelect,
    customPrompt,
    onCustomPromptChange,
    gender,
    onGenderChange,
    referenceStyleImage,
    onReferenceStyleUpload,
    onApplyStyles,
}) => {

    const activeBtnClasses = "bg-cyan-600 text-white font-semibold";
    const inactiveBtnClasses = "bg-transparent text-slate-300 hover:bg-slate-600/50";

    const { user } = useAuth();
    const { membershipTier, setNotification, hasUnlimitedStyleLayers } = useAppState();
    const isPremiumUser = Boolean(user);
    const lockedCategories = ['sunglasses', 'backgrounds', 'corrections'];
    const collapsibleCategories = new Set(['earrings', 'necklaces', 'advancedFilters', 'globalFashion', 'fantasyModes', 'stickers', 'celebrityLooks']);
    const NEW_CATEGORY_KEYS = new Set(['globalFashion', 'fantasyModes', 'stickers']);
    const baseLayerLimit = getMaxStyleLayersForTier(membershipTier);
    const tierUnlimited = isStyleLayerLimitUnlimited(membershipTier);
    const canLayerUnlimited = hasUnlimitedStyleLayers || tierUnlimited;
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [styleLikes, setStyleLikes] = useState<Record<string, number>>({});
    const selectedStyleNames = [
        ...selectedStyles.map((style) => style.name),
        ...(selectedSticker ? [`${selectedSticker.name} (sticker)`] : []),
    ];

    // Reset selected category if it becomes empty due to gender switch
    useEffect(() => {
        if (selectedCategory) {
            const config = STYLES_CONFIG[selectedCategory];
            const hasStyles = config?.styles.some(s => !s.gender || s.gender === gender || s.gender === 'unisex');
            if (!hasStyles) {
                setSelectedCategory(null);
            }
        }
    }, [gender, selectedCategory]);

    const referenceInputRef = useRef<HTMLInputElement>(null);

    const triggerAuthModal = (mode: 'login' | 'register') => {
        if (typeof window === 'undefined') {
            return;
        }
        const eventName = mode === 'login' ? 'facestyle:open-login' : 'facestyle:open-register';
        window.dispatchEvent(new CustomEvent(eventName, { detail: { source: 'sidebar-locked-category' } }));
    };

    const handleReferenceUploadClick = () => {
        referenceInputRef.current?.click();
    };

    const handleReferenceChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) {
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            if (typeof reader.result === 'string') {
                onReferenceStyleUpload(reader.result);
            }
        };

        reader.readAsDataURL(file);

        event.target.value = '';
    };

    const handleReferenceClear = () => {
        onReferenceStyleUpload(null);
    };

    const openUpgradeModal = () => {
        if (typeof window === 'undefined') {
            return;
        }
        window.dispatchEvent(new CustomEvent('facestyle:open-credit-modal', { detail: { origin: 'guest' } }));
    };

    const handleLockedStyle = (style: Style) => {
        const tierLabel = style.tier ? `${style.tier.charAt(0).toUpperCase()}${style.tier.slice(1)}` : 'Premium';
        setNotification({
            message: `${style.name} is part of the ${tierLabel} collection. Upgrade to unlock it.`,
            type: 'error',
        });
        openUpgradeModal();
    };

    useEffect(() => {
        const fetchLikes = async () => {
            try {
                const snapshot = await db.collection('styleLikes').get();
                const next: Record<string, number> = {};
                snapshot.forEach((doc) => {
                    const count = (doc.data().count as number) || 0;
                    next[doc.id] = count;
                });
                setStyleLikes(next);
            } catch (err) {
                console.warn('Unable to load style likes', err);
            }
        };
        void fetchLikes();
    }, []);

    // const toggleCollapse = (key: string) => {
    //     setCollapsed(prev => ({ ...prev, [key]: !prev[key] }));
    // };

    const handleStyleLike = async (style: Style) => {
        if (!user) {
            setNotification({ message: 'Sign in to like styles.', type: 'error' });
            return;
        }
        try {
            await db.collection('styleLikes').doc(style.id).set(
                {
                    count: firebase.firestore.FieldValue.increment(1),
                    updatedAt: Date.now(),
                },
                { merge: true },
            );
            setStyleLikes(prev => ({ ...prev, [style.id]: (prev[style.id] ?? 0) + 1 }));
            setNotification({ message: `You liked ${style.name}.`, type: 'success' });
        } catch (err) {
            console.error('Like failed', err);
            setNotification({ message: 'Unable to like this style right now.', type: 'error' });
        }
    };

    return (
        <div className="bg-slate-950/60 border border-cyan-500/20 shadow-xl shadow-cyan-500/20 backdrop-blur-sm rounded-2xl p-5 sm:p-6 space-y-6 h-full sticky top-28">

            <div className="space-y-2">
                <h3 className="text-lg font-semibold text-cyan-400">Subject</h3>
                <div className="flex bg-slate-700/50 rounded-lg p-1 w-full">
                    <button
                        onClick={() => onGenderChange('female')}
                        className={`w-1/2 py-2 rounded-md transition-colors text-sm ${gender === 'female' ? activeBtnClasses : inactiveBtnClasses}`}
                    >
                        Female
                    </button>
                    <button
                        onClick={() => onGenderChange('male')}
                        className={`w-1/2 py-2 rounded-md transition-colors text-sm ${gender === 'male' ? activeBtnClasses : inactiveBtnClasses}`}
                    >
                        Male
                    </button>
                </div>
            </div>

            {/* Category Selection or Drill-down */}
            {!selectedCategory ? (
                <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Categories</h3>
                    <div className="flex flex-wrap gap-2">
                        {Object.entries(STYLES_CONFIG).map(([key, config]) => {
                            const filteredStyles = config.styles.filter(style =>
                                !style.gender || style.gender === gender || style.gender === 'unisex'
                            );
                            if (filteredStyles.length === 0 && config.styles.length > 0) {
                                // Skip categories that are empty for this gender but exist for others
                                // (Optional: could show them disabled, but hiding is cleaner for drill-down)
                                return null;
                            }
                            if (config.styles.length === 0) return null;

                            const isNew = NEW_CATEGORY_KEYS.has(key);

                            return (
                                <button
                                    key={key}
                                    onClick={() => setSelectedCategory(key)}
                                    className="relative px-3 py-2 rounded-xl text-xs font-medium bg-slate-800/60 text-slate-300 border border-slate-700/50 hover:bg-slate-700 hover:border-cyan-500/30 transition-all flex items-center gap-2"
                                >
                                    {config.title}
                                    {isNew && (
                                        <span className="flex h-2 w-2 relative">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-pink-500"></span>
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setSelectedCategory(null)}
                                className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                                aria-label="Back to categories"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                            </button>
                            <h3 className="text-lg font-semibold text-cyan-400">
                                {STYLES_CONFIG[selectedCategory].title}
                            </h3>
                        </div>
                        {NEW_CATEGORY_KEYS.has(selectedCategory) && (
                            <span className="inline-flex items-center rounded-full bg-pink-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-pink-200 border border-pink-400/40">
                                New
                            </span>
                        )}
                    </div>

                    {(() => {
                        const key = selectedCategory;
                        const config = STYLES_CONFIG[key];
                        const filteredStyles = config.styles.filter(style =>
                            !style.gender || style.gender === gender || style.gender === 'unisex'
                        );
                        const isStickerCategory = key === 'stickers' || filteredStyles.some(style => style.isSticker);
                        const isLockedCategory = !isPremiumUser && lockedCategories.includes(key);

                        if (isLockedCategory) {
                            return (
                                <div className="bg-slate-800/40 border border-slate-700/60 rounded-lg p-6 text-center space-y-4">
                                    <div className="mx-auto w-12 h-12 rounded-full bg-slate-700/50 flex items-center justify-center text-cyan-500">
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                                    </div>
                                    <div className="space-y-2">
                                        <h4 className="text-sm font-semibold text-white">Premium Collection</h4>
                                        <p className="text-xs text-slate-400">
                                            Unlock {config.title.toLowerCase()} and more with a free account.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => triggerAuthModal('register')}
                                        className="w-full py-2 rounded-lg bg-cyan-600 text-slate-900 text-xs font-bold hover:bg-cyan-500 transition-colors"
                                    >
                                        Register Free
                                    </button>
                                </div>
                            );
                        }

                        return (
                            <>
                                {isStickerCategory && (
                                    <p className="text-[11px] text-slate-400 bg-slate-800/50 p-2 rounded-lg">
                                        Tap to drop a free sticker on your photo. Stickers do not use credits.
                                    </p>
                                )}
                                <div className="space-y-3">
                                    <div className="flex flex-wrap gap-2 overflow-y-auto pr-1 custom-scrollbar style-panel-scroll">
                                        {filteredStyles.map(style => {
                                            const likeCount = styleLikes[style.id] ?? 0;
                                            const isLockedStyle = !hasAccessToTier(membershipTier, style.tier);
                                            const isSelected = style.isSticker
                                                ? selectedSticker?.id === style.id
                                                : selectedStyles.some(s => s.id === style.id);
                                            const Icon = style.icon;

                                            const handleStyleClick = () => {
                                                if (isLockedStyle) {
                                                    handleLockedStyle(style);
                                                    return;
                                                }
                                                if (style.isSticker) {
                                                    onStickerSelect(style);
                                                    return;
                                                }
                                                onStyleSelect(style);
                                            };

                                            const handleLikeTap = (event: React.MouseEvent | React.KeyboardEvent) => {
                                                event.stopPropagation();
                                                if (isLockedStyle) {
                                                    handleLockedStyle(style);
                                                    return;
                                                }
                                                handleStyleLike(style);
                                            };

                                            return (
                                                <button
                                                    key={style.id}
                                                    type="button"
                                                    onClick={handleStyleClick}
                                                    title={isLockedStyle ? `Requires ${style.tier} plan` : style.name}
                                                    className={`group flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all shadow-sm ${
                                                        isSelected
                                                            ? 'bg-cyan-500 text-slate-900 border-cyan-500 shadow-[0_4px_18px_rgba(8,145,178,0.35)]'
                                                            : isLockedStyle
                                                                ? 'bg-slate-800/60 text-slate-500 border-slate-700 cursor-not-allowed'
                                                                : 'bg-slate-700 text-slate-200 border-slate-600 hover:bg-slate-600 hover:border-cyan-500/40'
                                                    }`}
                                                >
                                                    {style.stickerAsset ? (
                                                        <img
                                                            src={style.stickerAsset}
                                                            alt={style.name}
                                                            className="h-5 w-5 rounded-full object-contain"
                                                            loading="lazy"
                                                        />
                                                    ) : (
                                                        <Icon className={`h-4 w-4 ${isSelected ? 'text-slate-900' : 'text-cyan-200'}`} />
                                                    )}
                                                    <span className="line-clamp-1">{style.name}</span>
                                                    {isLockedStyle && <LockIcon className="h-3 w-3 text-slate-300" />}
                                                    <span
                                                        role="button"
                                                        tabIndex={0}
                                                        onClick={handleLikeTap}
                                                        onKeyDown={(event) => {
                                                            if (event.key === 'Enter' || event.key === ' ') {
                                                                event.preventDefault();
                                                                handleLikeTap(event);
                                                            }
                                                        }}
                                                        className="ml-auto inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold text-amber-100 hover:border-amber-200 focus:outline-none focus:ring-1 focus:ring-amber-300/70"
                                                        aria-label={`Like ${style.name}`}
                                                    >
                                                        <span aria-hidden="true">🔥</span>
                                                        <span>{likeCount}</span>
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                    {selectedStyleNames.length > 0 && (
                                        <div className="text-[11px] text-cyan-200 bg-cyan-900/20 p-2 rounded-lg border border-cyan-500/20">
                                            Selected: {selectedStyleNames.join(', ')}
                                        </div>
                                    )}
                                </div>
                            </>
                        );
                    })()}
                </div>
            )}

            <div>
                <h3 className="text-lg font-semibold text-cyan-400 mb-2">Hairstyle by Reference</h3>
                <p className="text-xs text-slate-400 mb-3">
                    (Optional) Upload a reference hair photo. The model follows: "Apply the reference hairstyle to the person's photo. Preserve face identity, skin tone, background; change only hair shape and texture to match the reference, natural lighting, photorealistic." Add a custom text prompt or second guide image if you need a bigger change.
                </p>
                <input
                    ref={referenceInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleReferenceChange}
                />
                <button
                    type="button"
                    onClick={handleReferenceUploadClick}
                    className="w-full flex items-center justify-center space-x-2 bg-slate-700 hover:bg-slate-600 text-slate-300 font-semibold py-3 px-4 rounded-lg transition-colors"
                >
                    <UploadIcon className="w-5 h-5" />
                    <span>{referenceStyleImage ? 'Change Style Reference' : 'Upload Style Reference'}</span>
                </button>
                {referenceStyleImage && (
                    <div className="mt-3">
                        <div className="relative">
                            <img src={referenceStyleImage} alt="Style reference" className="w-full rounded-md border border-slate-700" />
                            <button
                                type="button"
                                onClick={handleReferenceClear}
                                className="absolute top-2 right-2 text-xs bg-black/70 text-white px-2 py-1 rounded hover:bg-red-500 transition-colors"
                            >
                                Remove
                            </button>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-2">Only the hairstyle is mirrored. Face geometry, skin tone, lighting, background, and makeup remain exactly the same. Add extra text or another guide image for stronger hair variations.</p>
                    </div>
                )}
            </div>

            <div>
                <h3 className="text-lg font-semibold text-cyan-400 mb-2">Custom Adjustments</h3>
                <p className="text-xs text-slate-400 mb-3">Dial in hair-specific tweaks, e.g., "add curtain bangs", "make the hair chestnut brown with extra volume".</p>
                <textarea
                    value={customPrompt}
                    onChange={(e) => onCustomPromptChange(e.target.value)}
                    placeholder="Describe the hair adjustments you want..."
                    className="w-full h-24 bg-slate-700 border border-slate-600 rounded-md p-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
                />
                <button
                    type="button"
                    onClick={() => onApplyStyles?.()}
                    disabled={!onApplyStyles}
                    className="mt-3 w-full rounded-lg bg-gradient-to-r from-cyan-500/80 to-sky-500/80 py-3 text-sm font-semibold text-white transition-all hover:from-cyan-500 hover:to-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Apply Styles
                </button>
                <p className="mt-2 text-[11px] text-slate-500 text-center">
                    {canLayerUnlimited
                        ? (hasUnlimitedStyleLayers && membershipTier === 'starter'
                            ? 'Unlimited layering unlocked with your Style Booster pack.'
                            : 'Pro & Elite members can layer unlimited presets per apply.'
                        )
                        : `Starter plan limit: up to ${baseLayerLimit} styles per apply. Upgrade for unlimited layering.`}
                </p>
            </div>
        </div>
    );
};

export default Sidebar;
