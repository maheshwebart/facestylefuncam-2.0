import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { useDropzone } from 'react-dropzone';
import { Style } from '../types';
import { useAppState } from '../hooks/useAppState';
import { applyFaceStyle } from '../services/geminiService';
import { storage } from '../firebase';
import { db } from '../firebase';
import firebase from 'firebase/compat/app';
import { useAuth } from '../hooks/useAuth';
import Loader from './Loader';
import CameraCapture from './CameraCapture';
import TermsModal from './TermsModal';
import buyCreditsBanner from '../Banner/buy-credits-banner.png';
import { UploadIcon, CameraIcon, DownloadIcon, TrashIcon, DiscordIcon, ArrowNortheastIcon, ShoppingSparkIcon, SwordsIcon } from './icons';
import { getDiscordInviteUrl } from '../utils/communityLinks';
import { hasAccessToTier } from '../utils/tierAccess';
import { trackImageUpload, trackImageProcessingStart, trackStyleApplied } from '../utils/gtmTracking';
import { getActiveAffiliateProducts } from '../utils/affiliateProducts';
import { getRecommendedAmazonCategories } from '../utils/amazonCategories';
import TextOverlayControls from './TextOverlayControls';
import { TEXT_STYLE_PRESETS, type TextStylePreset } from '../data/textStylePresets';
import { requestNavigation } from '../utils/navigation';

interface ImageProcessorProps {
    selectedStyles: Style[];
    customPrompt: string;
    gender: 'female' | 'male';
    referenceStyleImage: string | null;
    selectedSticker: Style | null;
    onRegisterUploadTrigger?: (openFn: () => void) => void;
    onRegisterApplyTrigger?: (applyFn: () => void) => void;
    onLuckyStyles?: (context: { hasOriginal: boolean }) => void;
    presetOriginalImage?: string | null;
    onPresetOriginalConsumed?: () => void;
}

type StyledImageState = {
    raw: string;
    display: string;
    createdAt: number;
};

const ImageProcessor: React.FC<ImageProcessorProps> = ({
    selectedStyles,
    customPrompt,
    gender,
    referenceStyleImage,
    selectedSticker,
    onRegisterUploadTrigger,
    onRegisterApplyTrigger,
    onLuckyStyles,
    presetOriginalImage,
    onPresetOriginalConsumed,
}) => {
    const { user } = useAuth();
    const [originalImage, setOriginalImage] = useState<string | null>(null);
    const [styledImage, setStyledImage] = useState<StyledImageState | null>(null);
    const [appliedStyles, setAppliedStyles] = useState<Style[]>([]);
    const [stickerPlacement, setStickerPlacement] = useState<'top-left' | 'top-right'>('top-right');
    const [overlayText, setOverlayText] = useState('');
    const [textPresetId, setTextPresetId] = useState<string>(TEXT_STYLE_PRESETS[0]?.id ?? 'minimal');
    const [overlayFontSize, setOverlayFontSize] = useState(32);
    const [overlayColor, setOverlayColor] = useState('#f9fafb');
    const styledContainerRef = useRef<HTMLDivElement | null>(null);
    const uploadPanelRef = useRef<HTMLDivElement | null>(null);
    const [previewBaseSize, setPreviewBaseSize] = useState<number | null>(null);
    const shareAssetRef = useRef<{ url: string; path: string } | null>(null);
    const processingStartRef = useRef<number | null>(null);
    const [isUploadingShare, setIsUploadingShare] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showCamera, setShowCamera] = useState(false);
    const [highlightUpload, setHighlightUpload] = useState(false);
    const { spendCredits, addHistoryItem, setNotification, addCredits, credits, membershipTier, setFaceCardSource } = useAppState();

    const affiliateStyles = useMemo(
        () => selectedStyles.filter((style): style is Style & { affiliateUrl: string } => Boolean(style.affiliateUrl)),
        [selectedStyles],
    );

    const [showTermsModal, setShowTermsModal] = useState(false);
    const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
    const [showProcessingUpsell, setShowProcessingUpsell] = useState(false);
    const SHARE_MESSAGE = 'Just tried a new AI hairstyle on FaceStyle.fun!';
    const curatedAffiliateProducts = useMemo(() => getActiveAffiliateProducts(4), []);
    const amazonCategoryRecommendations = useMemo(
        () => getRecommendedAmazonCategories(selectedStyles.map(style => style.category), 2),
        [selectedStyles],
    );
    const resolvedOverlayText = overlayText.trim();
    const activeTextPreset = useMemo<TextStylePreset | null>(
        () => TEXT_STYLE_PRESETS.find((preset) => preset.id === textPresetId) ?? TEXT_STYLE_PRESETS[0] ?? null,
        [textPresetId],
    );
    const canApply = Boolean(originalImage) && (selectedStyles.length > 0 || Boolean(referenceStyleImage)) && !isLoading;
    const isStarterOrGuest = !user || membershipTier === 'starter';
    const isLastFreeCredit = credits <= 1;

    useEffect(() => {
        const element = styledContainerRef.current;
        if (!element) {
            return;
        }
        const updateSize = () => {
            const base = Math.min(element.clientWidth || 0, element.clientHeight || 0);
            if (base > 0) {
                setPreviewBaseSize(base);
            }
        };
        updateSize();
        const observer = new ResizeObserver(updateSize);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const handleHighlightUpload = () => {
            setHighlightUpload(true);
            uploadPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            window.setTimeout(() => setHighlightUpload(false), 2400);
        };
        window.addEventListener('facestyle:highlight-upload', handleHighlightUpload);
        return () => window.removeEventListener('facestyle:highlight-upload', handleHighlightUpload);
    }, []);

    const pickStickerPlacement = useCallback(async (imageSrc: string): Promise<'top-left' | 'top-right'> => {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const context = canvas.getContext('2d');
                    if (!context) {
                        resolve('top-right');
                        return;
                    }
                    context.drawImage(img, 0, 0);
                    const sampleWidth = Math.max(Math.round(img.width * 0.28), 24);
                    const sampleHeight = Math.max(Math.round(img.height * 0.24), 24);
                    const margin = Math.max(Math.round(Math.min(img.width, img.height) * 0.02), 4);
                    const scoreArea = (x: number, y: number) => {
                        const width = Math.min(sampleWidth, img.width - x);
                        const height = Math.min(sampleHeight, img.height - y);
                        if (width <= 0 || height <= 0) {
                            return Number.POSITIVE_INFINITY;
                        }
                        const data = context.getImageData(x, y, width, height).data;
                        let sum = 0;
                        let sumSq = 0;
                        let count = 0;
                        for (let i = 0; i < data.length; i += 4) {
                            const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
                            sum += lum;
                            sumSq += lum * lum;
                            count += 1;
                        }
                        if (count === 0) {
                            return Number.POSITIVE_INFINITY;
                        }
                        const mean = sum / count;
                        return sumSq / count - mean * mean;
                    };
                    const leftScore = scoreArea(margin, margin);
                    const rightScore = scoreArea(Math.max(img.width - sampleWidth - margin, 0), margin);
                    if (leftScore === Number.POSITIVE_INFINITY && rightScore === Number.POSITIVE_INFINITY) {
                        resolve('top-right');
                        return;
                    }
                    if (leftScore + 5 < rightScore) {
                        resolve('top-left');
                        return;
                    }
                    if (rightScore + 5 < leftScore) {
                        resolve('top-right');
                        return;
                    }
                    resolve('top-right');
                } catch {
                    resolve('top-right');
                }
            };
            img.onerror = () => resolve('top-right');
            const sanitizedSrc = imageSrc.includes('#') ? imageSrc.split('#')[0] : imageSrc;
            img.src = sanitizedSrc;
        });
    }, []);

    const baseImageForSticker = styledImage?.raw ?? originalImage;

    useEffect(() => {
        if (!selectedSticker) {
            setStickerPlacement('top-right');
            return;
        }
        if (!baseImageForSticker) {
            return;
        }
        let active = true;
        void pickStickerPlacement(baseImageForSticker).then((placement) => {
            if (active) {
                setStickerPlacement(placement);
            }
        });
        return () => {
            active = false;
        };
    }, [baseImageForSticker, pickStickerPlacement, selectedSticker]);

    const createWatermarkedImage = useCallback((imageSrc: string, targetSize?: { width: number; height: number }): Promise<string> => {
        return new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = async () => {
                const canvas = document.createElement('canvas');
                const targetWidth = targetSize?.width ?? image.width;
                const targetHeight = targetSize?.height ?? image.height;
                canvas.width = targetWidth;
                canvas.height = targetHeight;
                const context = canvas.getContext('2d');

                if (!context) {
                    reject(new Error('Could not create drawing context'));
                    return;
                }

                const scale = Math.max(targetWidth / image.width, targetHeight / image.height);
                const drawWidth = image.width * scale;
                const drawHeight = image.height * scale;
                const dx = (targetWidth - drawWidth) / 2;
                const dy = (targetHeight - drawHeight) / 2;

                context.drawImage(image, dx, dy, drawWidth, drawHeight);

                const drawSticker = (): Promise<void> => new Promise((stickerResolve) => {
                    if (!selectedSticker?.stickerAsset) {
                        stickerResolve();
                        return;
                    }
                    const stickerImg = new Image();
                    stickerImg.onload = () => {
                        const baseMargin = Math.max(Math.round(Math.min(canvas.width, canvas.height) * 0.02), 12);
                        const maxAllowedWidth = Math.max(canvas.width * 0.45, 140);
                        const stickerWidth = Math.min(Math.max(Math.round(canvas.width * 0.28), 72), maxAllowedWidth);
                        const ratio = stickerImg.height && stickerImg.width ? stickerImg.height / stickerImg.width : 1;
                        const stickerHeight = Math.max(Math.round(stickerWidth * ratio), 48);
                        const placement = stickerPlacement === 'top-left' ? 'top-left' : 'top-right';
                        const x = placement === 'top-right' ? canvas.width - stickerWidth - baseMargin : baseMargin;
                        const y = baseMargin;
                        context.drawImage(stickerImg, x, y, stickerWidth, stickerHeight);
                        stickerResolve();
                    };
                    stickerImg.onerror = () => stickerResolve();
                    stickerImg.src = selectedSticker.stickerAsset;
                });

                await drawSticker();

                const escapeHtml = (value: string) =>
                    value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

                const toKebabCase = (key: string) => key.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
                const styleValueToString = (value: unknown): string => {
                    if (value === undefined || value === null) {
                        return '';
                    }
                    if (typeof value === 'number') {
                        return Number.isFinite(value) ? `${value}` : '';
                    }
                    return String(value);
                };
                const styleObjectToCss = (style: React.CSSProperties): string =>
                    Object.entries(style)
                        .filter(([, val]) => val !== undefined && val !== null && val !== '')
                        .map(([key, val]) => `${toKebabCase(key)}:${styleValueToString(val)}`)
                        .join(';');

                const drawTextOverlay = (): Promise<void> =>
                    new Promise((overlayResolve) => {
                        if (!resolvedOverlayText || !activeTextPreset) {
                            overlayResolve();
                            return;
                        }
                        const baseSize = previewBaseSize && previewBaseSize > 0 ? previewBaseSize : Math.min(canvas.width, canvas.height);
                        const sizeRatio = Math.min(canvas.width, canvas.height) / Math.max(baseSize, 1);
                        const normalizedFontSize = Math.max(Math.round(overlayFontSize * sizeRatio), 14);
                        const overlayMargin = Math.max(Math.round(Math.min(canvas.width, canvas.height) * 0.08), 32);
                        const effectiveColor = overlayColor || activeTextPreset.css.color || '#f9fafb';
                        const drawFallbackText = () => {
                            const lines = resolvedOverlayText.split(/\n+/).map(line => line.trim()).filter(Boolean);
                            if (lines.length === 0) {
                                overlayResolve();
                                return;
                            }
                            const fontFamily = (activeTextPreset.css.fontFamily as string) || "'Inter', sans-serif";
                            const fontWeight = activeTextPreset.css.fontWeight || 700;
                            const lineHeight = 1.2;
                            context.save();
                            context.textAlign = 'center';
                            context.textBaseline = 'bottom';
                            context.font = `${fontWeight} ${normalizedFontSize}px ${fontFamily}`;
                            const maxLineWidth = Math.max(...lines.map(line => context.measureText(line).width));
                            const totalHeight = lines.length * normalizedFontSize * lineHeight;
                            const paddingX = activeTextPreset.css.background ? normalizedFontSize * 0.6 : 0;
                            const paddingY = activeTextPreset.css.background ? normalizedFontSize * 0.5 : 0;
                            const boxWidth = maxLineWidth + paddingX * 2;
                            const boxHeight = totalHeight + paddingY * 2;
                            const x = canvas.width / 2;
                            const yBase = canvas.height - overlayMargin;
                            const boxX = x - boxWidth / 2;
                            const boxY = yBase - boxHeight;
                            if (activeTextPreset.css.background) {
                                context.fillStyle = activeTextPreset.css.background as string;
                                const radius = 12;
                                const radiusClamped = Math.min(radius, boxWidth / 2, boxHeight / 2);
                                context.beginPath();
                                context.moveTo(boxX + radiusClamped, boxY);
                                context.lineTo(boxX + boxWidth - radiusClamped, boxY);
                                context.quadraticCurveTo(boxX + boxWidth, boxY, boxX + boxWidth, boxY + radiusClamped);
                                context.lineTo(boxX + boxWidth, boxY + boxHeight - radiusClamped);
                                context.quadraticCurveTo(boxX + boxWidth, boxY + boxHeight, boxX + boxWidth - radiusClamped, boxY + boxHeight);
                                context.lineTo(boxX + radiusClamped, boxY + boxHeight);
                                context.quadraticCurveTo(boxX, boxY + boxHeight, boxX, boxY + boxHeight - radiusClamped);
                                context.lineTo(boxX, boxY + radiusClamped);
                                context.quadraticCurveTo(boxX, boxY, boxX + radiusClamped, boxY);
                                context.closePath();
                                context.fill();
                            }
                            const shadow = typeof activeTextPreset.css.textShadow === 'string' ? activeTextPreset.css.textShadow : '';
                            const shadowMatch = shadow.match(/(-?\d+px)\s+(-?\d+px)\s+(\d+px)\s+(rgba?\([^)]+\)|#[0-9a-fA-F]+)/);
                            if (shadowMatch) {
                                context.shadowOffsetX = parseFloat(shadowMatch[1]);
                                context.shadowOffsetY = parseFloat(shadowMatch[2]);
                                context.shadowBlur = parseFloat(shadowMatch[3]);
                                context.shadowColor = shadowMatch[4];
                            }
                            context.fillStyle = effectiveColor;
                            lines.forEach((line, index) => {
                                const lineY = yBase - (lines.length - 1 - index) * normalizedFontSize * lineHeight - paddingY;
                                context.fillText(line, x, lineY);
                            });
                            context.restore();
                            overlayResolve();
                        };

                        const textStyle: React.CSSProperties = {
                            ...activeTextPreset.css,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: `${normalizedFontSize}px`,
                            lineHeight: 1.2,
                            textAlign: 'center',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                            maxWidth: '88%',
                            color: effectiveColor,
                        };
                        if (!textStyle.padding) {
                            textStyle.padding = activeTextPreset.css.background ? '10px 18px' : '6px 10px';
                        }
                        if (activeTextPreset.css.background && !textStyle.borderRadius) {
                            textStyle.borderRadius = '12px';
                        }
                        const textStyleString = styleObjectToCss(textStyle);
                        const containerStyle = styleObjectToCss({
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'flex-end',
                            justifyContent: 'center',
                            padding: `${overlayMargin}px`,
                            boxSizing: 'border-box',
                        });
                        const safeText = escapeHtml(resolvedOverlayText).replace(/\n/g, '<br/>');
                        const svg = `
                            <svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}">
                                <foreignObject width="100%" height="100%">
                                    <div xmlns="http://www.w3.org/1999/xhtml" style="${containerStyle}">
                                        <span style="${textStyleString}">${safeText}</span>
                                    </div>
                                </foreignObject>
                            </svg>
                        `;
                        const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const overlayImage = new Image();
                        overlayImage.onload = () => {
                            try {
                                context.drawImage(overlayImage, 0, 0, canvas.width, canvas.height);
                                overlayResolve();
                            } catch {
                                drawFallbackText();
                            } finally {
                                URL.revokeObjectURL(url);
                            }
                        };
                        overlayImage.onerror = () => {
                            URL.revokeObjectURL(url);
                            drawFallbackText();
                        };
                        overlayImage.src = url;
                    });

                await drawTextOverlay();

                const maxDimension = Math.max(canvas.width, canvas.height);
                const fontSize = Math.max(Math.round(maxDimension * 0.04), 24);
                const margin = Math.max(Math.round(maxDimension * 0.025), 18);
                const watermarkText = 'FaceStyle.fun';

                context.font = `${fontSize}px 'Inter', sans-serif`;
                context.textBaseline = 'bottom';
                const textWidth = context.measureText(watermarkText).width;
                const x = canvas.width - textWidth - margin;
                const y = canvas.height - margin;

                const paddingX = fontSize * 0.5;
                const paddingY = fontSize * 0.45;

                const boxX = x - paddingX;
                const boxY = y - fontSize - paddingY;
                const boxWidth = textWidth + paddingX * 2;
                const boxHeight = fontSize + paddingY * 1.6;
                const radius = Math.min(fontSize * 0.5, 18);

                const drawRoundedRect = (cx: CanvasRenderingContext2D, rx: number, ry: number, w: number, h: number, r: number) => {
                    const radiusClamped = Math.min(r, w / 2, h / 2);
                    cx.beginPath();
                    cx.moveTo(rx + radiusClamped, ry);
                    cx.lineTo(rx + w - radiusClamped, ry);
                    cx.quadraticCurveTo(rx + w, ry, rx + w, ry + radiusClamped);
                    cx.lineTo(rx + w, ry + h - radiusClamped);
                    cx.quadraticCurveTo(rx + w, ry + h, rx + w - radiusClamped, ry + h);
                    cx.lineTo(rx + radiusClamped, ry + h);
                    cx.quadraticCurveTo(rx, ry + h, rx, ry + h - radiusClamped);
                    cx.lineTo(rx, ry + radiusClamped);
                    cx.quadraticCurveTo(rx, ry, rx + radiusClamped, ry);
                    cx.closePath();
                };

                const gradient = context.createLinearGradient(boxX, boxY, boxX, boxY + boxHeight);
                gradient.addColorStop(0, 'rgba(15, 23, 42, 0.82)');
                gradient.addColorStop(1, 'rgba(12, 74, 110, 0.78)');

                context.save();
                context.shadowColor = 'rgba(0, 0, 0, 0.3)';
                context.shadowBlur = Math.max(4, Math.round(fontSize * 0.18));
                context.shadowOffsetY = Math.max(2, Math.round(fontSize * 0.08));
                drawRoundedRect(context, boxX, boxY, boxWidth, boxHeight, radius);
                context.fillStyle = gradient;
                context.fill();
                context.strokeStyle = 'rgba(255, 255, 255, 0.18)';
                context.lineWidth = Math.max(1, Math.round(fontSize * 0.05));
                context.stroke();
                context.restore();

                context.fillStyle = 'rgba(255, 255, 255, 0.94)';
                context.fillText(watermarkText, x, y);

                resolve(canvas.toDataURL('image/png'));
            };
            image.onerror = () => reject(new Error('Unable to load image for watermarking'));
            const sanitizedSrc = imageSrc.includes('#') ? imageSrc.split('#')[0] : imageSrc;
            image.src = sanitizedSrc;
        });
    }, [selectedSticker, stickerPlacement, resolvedOverlayText, activeTextPreset, overlayFontSize, overlayColor]);

    const dataUrlToBlob = useCallback((dataUrl: string): Blob => {
        const parts = dataUrl.split(',');
        const mimeMatch = parts[0].match(/:(.*?);/);
        const mime = mimeMatch?.[1] ?? 'image/png';
        const binary = atob(parts[1]);
        const length = binary.length;
        const array = new Uint8Array(length);
        for (let i = 0; i < length; i += 1) {
            array[i] = binary.charCodeAt(i);
        }
        return new Blob([array], { type: mime });
    }, []);

    const resizeImageToCanvas = useCallback((dataUrl: string, targetWidth: number, targetHeight: number): Promise<string> => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = targetWidth;
                canvas.height = targetHeight;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    reject(new Error('Could not prepare canvas'));
                    return;
                }
                const scale = Math.max(targetWidth / img.width, targetHeight / img.height);
                const drawWidth = img.width * scale;
                const drawHeight = img.height * scale;
                const dx = (targetWidth - drawWidth) / 2;
                const dy = (targetHeight - drawHeight) / 2;
                ctx.drawImage(img, dx, dy, drawWidth, drawHeight);
                resolve(canvas.toDataURL('image/png'));
            };
            img.onerror = () => reject(new Error('Unable to resize image'));
            img.src = dataUrl;
        });
    }, []);

    type SharePlatform = 'twitter' | 'facebook' | 'whatsapp';
    type ExportPlatform = 'instagram-square' | 'instagram-portrait' | 'instagram-story' | 'facebook-landscape' | 'pinterest-portrait';

    const EXPORT_SIZES: Record<ExportPlatform, { label: string; width: number; height: number }> = {
        'instagram-square': { label: 'Instagram Square 1080x1080', width: 1080, height: 1080 },
        'instagram-portrait': { label: 'Instagram Portrait 1080x1350', width: 1080, height: 1350 },
        'instagram-story': { label: 'Instagram Story/Reel 1080x1920', width: 1080, height: 1920 },
        'facebook-landscape': { label: 'Facebook 1200x630', width: 1200, height: 630 },
        'pinterest-portrait': { label: 'Pinterest 1000x1500', width: 1000, height: 1500 },
    };

    const resetShareAsset = useCallback(() => {
        shareAssetRef.current = null;
        setIsUploadingShare(false);
    }, []);

    const ensureShareAsset = useCallback(async (): Promise<string> => {
        if (shareAssetRef.current?.url) {
            return shareAssetRef.current.url;
        }

        if (!styledImage) {
            throw new Error('No styled image available to share.');
        }

        setIsUploadingShare(true);
        try {
            const watermarkedImage = await createWatermarkedImage(styledImage.raw);
            const blob = dataUrlToBlob(watermarkedImage);
            const sharePath = `shares/${Date.now()}-${Math.random().toString(36).slice(2)}.png`;
            const ref = storage.ref().child(sharePath);
            await ref.put(blob, { contentType: blob.type });
            const url = await ref.getDownloadURL();
            const asset = { url, path: sharePath };
            shareAssetRef.current = asset;
            return url;
        } catch (err) {
            console.error('Share asset upload failed', err);
            setNotification({ message: 'Unable to prepare a shareable image right now. Please try again.', type: 'error' });
            throw err;
        } finally {
            setIsUploadingShare(false);
        }
    }, [styledImage, createWatermarkedImage, dataUrlToBlob, setNotification]);

    useEffect(() => {
        return () => {
            resetShareAsset();
        };
    }, [resetShareAsset]);

    useEffect(() => {
        resetShareAsset();
    }, [resetShareAsset, selectedSticker, stickerPlacement, styledImage?.raw, resolvedOverlayText, textPresetId, overlayFontSize, overlayColor]);

    const openShareWindow = useCallback((url: string) => {
        const newWindow = window.open(url, '_blank', 'noopener,noreferrer');
        if (!newWindow) {
            setNotification({ message: 'Please allow pop-ups to share your look.', type: 'warning' });
        }
    }, [setNotification]);

    const handleShareTo = useCallback(async (platform: SharePlatform) => {
        if (!styledImage) {
            return;
        }

        try {
            const shareUrl = await ensureShareAsset();
            const encodedMessage = encodeURIComponent(SHARE_MESSAGE);
            const encodedUrl = encodeURIComponent(shareUrl);
            let targetUrl = '';

            if (platform === 'twitter') {
                targetUrl = `https://twitter.com/intent/tweet?text=${encodedMessage}&url=${encodedUrl}`;
            } else if (platform === 'facebook') {
                targetUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedMessage}`;
            } else if (platform === 'whatsapp') {
                targetUrl = `https://api.whatsapp.com/send?text=${encodedMessage}%20${encodedUrl}`;
            }

            if (!targetUrl) {
                setNotification({ message: 'Unable to open share window.', type: 'error' });
                return;
            }

            openShareWindow(targetUrl);
        } catch (err) {
            // Notification emitted via ensureShareAsset on failure.
        }
    }, [styledImage, ensureShareAsset, openShareWindow, setNotification]);

    const handleCopyLink = useCallback(async () => {
        if (!navigator.clipboard) {
            setNotification({ message: 'Clipboard is not available on this device.', type: 'error' });
            return;
        }

        try {
            const shareUrl = await ensureShareAsset();
            await navigator.clipboard.writeText(`${SHARE_MESSAGE} ${shareUrl}`);
            setNotification({ message: 'Share link copied to clipboard.', type: 'success' });
        } catch (err) {
            if (!styledImage) {
                setNotification({ message: 'Generate a style before sharing.', type: 'error' });
            } else {
                setNotification({ message: 'Unable to copy link right now.', type: 'error' });
            }
        }
    }, [ensureShareAsset, setNotification, styledImage]);

    const handleNativeShare = useCallback(async () => {
        if (!styledImage) {
            return;
        }

        let shareUrl: string;
        try {
            shareUrl = await ensureShareAsset();
        } catch (err) {
            return;
        }

        try {
            const watermarkedImage = await createWatermarkedImage(styledImage.raw);
            const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };

            if (navigator.share && typeof navigator.share === 'function') {
                if (typeof File !== 'undefined') {
                    const blob = dataUrlToBlob(watermarkedImage);
                    const file = new File([blob], `facestyle-${Date.now()}.png`, { type: blob.type });
                    if (nav.canShare && nav.canShare({ files: [file] })) {
                        await navigator.share({
                            files: [file],
                            title: 'My FaceStyle look',
                            text: SHARE_MESSAGE,
                            url: shareUrl,
                        });
                        setNotification({ message: 'Shared successfully!', type: 'success' });
                        return;
                    }
                }

                await navigator.share({
                    title: 'My FaceStyle look',
                    text: SHARE_MESSAGE,
                    url: shareUrl,
                });
                setNotification({ message: 'Shared successfully!', type: 'success' });
                return;
            }

            await handleShareTo('twitter');
        } catch (err) {
            console.error(err);
            setNotification({ message: 'Sharing is not supported on this device.', type: 'error' });
        }
    }, [styledImage, ensureShareAsset, createWatermarkedImage, dataUrlToBlob, setNotification, handleShareTo]);

    const handleFaceCardNavigation = useCallback(() => {
        if (!styledImage) {
            setNotification({ message: 'Generate a look before creating a greeting card.', type: 'error' });
            return;
        }
        setFaceCardSource({
            imageUrl: styledImage.raw || styledImage.display,
            createdAt: Date.now(),
        });
        requestNavigation('/face-card');
        setNotification({
            message: 'Opening the greeting card studio with this selfie.',
            type: 'success',
        });
    }, [setNotification, setFaceCardSource, styledImage]);

    const handleBattleNavigation = useCallback(() => {
        if (!styledImage) {
            setNotification({ message: 'Generate a look before entering the arena.', type: 'error' });
            return;
        }
        // Navigate to Battle Mode with the image
        // We use requestNavigation but we might need to pass state differently if it relies on react-router useNavigate state.
        // requestNavigation is a wrapper, let's assume it handles string paths. 
        // If we need state (battleImage), we often need the router directly.
        // Assuming App.tsx handles routing.

        // Since requestNavigation might trigger a window.location change or history push, 
        // we might not passing state easily depending on its implementation.
        // BUT, looking at App.tsx (implied), it's likely standard React Router.
        // We can just use the path and if we need to pass state, we might need a direct navigation hook here.
        // OR we can pass it via URL query, but data URLs are too long for query params.

        // WORKAROUND: Use a global event or store if requestNavigation is strict.
        // BUT, since we have 'setFaceCardSource' in context, maybe we add 'setBattleSource' too?
        // Or simpler: Just rely on History. 
        // User generates -> Saved to History -> User goes to Battle -> Picks from History.
        // THIS BUTTON: Should ideally auto-select it.
        // Let's rely on standard navigate if available, or just modify requestNavigation to accept state?
        // For now, let's try pushing to history (since ImageProcessor has no useNavigate hook imported yet).
        // Actually, ImageProcessor is likely inside a Router.

        // Let's emit a custom event that App.tsx or a listener can pick up, similarly to how Credits are handled?
        // No, standard react-router is best.

        // Let's use `requestNavigation('/battle', { state: { battleImage: styledImage.raw } })` if supported.
        // If not, we'll implement it.
        requestNavigation('/battle', { state: { battleImage: styledImage.raw } });

    }, [styledImage]);

    const handlePlatformDownload = useCallback(async (platform: ExportPlatform) => {
        if (!styledImage) {
            setNotification({ message: 'Generate a style before downloading.', type: 'error' });
            return;
        }
        const config = EXPORT_SIZES[platform];
        if (!config) {
            return;
        }
        try {
            const exportDataUrl = await createWatermarkedImage(styledImage.raw, { width: config.width, height: config.height });
            const link = document.createElement('a');
            link.href = exportDataUrl;
            link.download = `facestyle-${platform}-${Date.now()}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (err) {
            console.error(err);
            setNotification({ message: `Could not prepare ${config.label} download. Please try again.`, type: 'error' });
        }
    }, [createWatermarkedImage, setNotification, styledImage]);
    const checkTermsAndProceed = useCallback((action: () => void) => {
        if (typeof window === 'undefined') {
            action();
            return;
        }
        if (localStorage.getItem('termsAccepted') === 'true') {
            action();
        } else {
            setPendingAction(() => action);
            setShowTermsModal(true);
        }
    }, [setShowTermsModal, setPendingAction]);

    const processFile = useCallback((file: File) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            setOriginalImage(e.target?.result as string);
            setStyledImage(null);
            setError(null);
            resetShareAsset();
            trackImageUpload({
                source: 'file-picker',
                fileType: file.type,
                fileSizeBytes: file.size,
            });
        };
        reader.readAsDataURL(file);
    }, [setOriginalImage, setStyledImage, setError, resetShareAsset]);

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (file) {
            checkTermsAndProceed(() => processFile(file));
        }
    }, [checkTermsAndProceed, processFile]);

    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        onDrop,
        accept: { 'image/*': ['.jpeg', '.png', '.jpg'] },
        multiple: false,
    });

    const openRef = useRef<() => void>(() => undefined);
    useEffect(() => {
        openRef.current = open;
    }, [open]);

    useEffect(() => {
        if (!onRegisterUploadTrigger) {
            return;
        }
        onRegisterUploadTrigger(() => {
            openRef.current?.();
        });
    }, [onRegisterUploadTrigger]);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }
        if (localStorage.getItem('termsAccepted') === 'true') {
            return;
        }
        setShowTermsModal(true);
    }, []);

    useEffect(() => {
        if (!presetOriginalImage) {
            return;
        }
        setOriginalImage(presetOriginalImage);
        setStyledImage(null);
        setError(null);
        onPresetOriginalConsumed?.();
    }, [presetOriginalImage, onPresetOriginalConsumed]);

    const executeStyling = useCallback(async () => {
        const trimmedPrompt = customPrompt.trim();
        if (!originalImage) {
            setError("Please upload or capture a photo before applying styles.");
            return;
        }
        if (selectedStyles.length === 0 && !referenceStyleImage && !trimmedPrompt) {
            setError("Pick a preset/style, load a reference image, or add custom adjustments before applying.");
            return;
        }

        const gatedStyle = selectedStyles.find(style => !hasAccessToTier(membershipTier, style.tier));
        if (gatedStyle) {
            const tierLabel = gatedStyle.tier
                ? `${gatedStyle.tier.charAt(0).toUpperCase()}${gatedStyle.tier.slice(1)}`
                : 'Premium';
            const message = `${gatedStyle.name} requires the ${tierLabel} membership.`;
            setError(message);
            setNotification({ message: `${message} Upgrade to unlock it.`, type: 'error' });
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('facestyle:open-credit-modal', { detail: { origin: 'guest' } }));
            }
            return;
        }

        resetShareAsset();

        let creditSpent = false;
        try {
            const creditUsed = await spendCredits(1);
            if (!creditUsed) {
                return;
            }
            creditSpent = true;
        } catch (creditErr) {
            const message = creditErr instanceof Error ? creditErr.message : 'Unable to use a credit right now.';
            setError(`Error: ${message}`);
            setNotification({ message: `Could not start styling: ${message}`, type: 'error' });
            return;
        }

        setIsLoading(true);
        setError(null);
        setStyledImage(null);
        processingStartRef.current = Date.now();
        const presetStyles = selectedStyles.filter((style) => !style.isSticker);
        const stickerStyles = selectedSticker ? [selectedSticker] : [];
        const styleIds = [...presetStyles.map((style) => style.id), ...stickerStyles.map((style) => style.id)];
        const styleNames = [
            ...presetStyles.map((style) => style.name),
            ...stickerStyles.map((style) => `${style.name} (sticker)`),
        ];
        trackImageProcessingStart({
            styleIds,
            styleNames,
            hasReference: Boolean(referenceStyleImage),
            hasCustomPrompt: Boolean(trimmedPrompt),
            gender,
        });

        try {
            const base64Data = originalImage.split(',')[1];
            const mimeType = originalImage.match(/:(.*?);/)?.[1] ?? 'image/png';

            const styleDirections: string[] = [];

            const ensureSentence = (text: string) => {
                const trimmed = text.trim();
                if (!trimmed) {
                    return '';
                }
                return /[.!?"]$/.test(trimmed) ? trimmed : `${trimmed}.`;
            };

            if (presetStyles.length > 0) {
                presetStyles.forEach((style) => {
                    const formatted = ensureSentence(style.prompt);
                    if (formatted.length > 0) {
                        styleDirections.push(`Preset "${style.name}": ${formatted}`);
                    }
                });
            }

            if (referenceStyleImage) {
                styleDirections.push("Apply the reference hairstyle to the person's photo. Preserve face identity, skin tone, and background; adjust only hair length, volume, and texture to match the reference with natural, photorealistic lighting. Make the hairstyle visibly different from the original photo.");
            }

            if (styleDirections.length === 0 && trimmedPrompt.length > 0) {
                styleDirections.push('Use the custom adjustments to guide the transformation while respecting all guardrails.');
            }

            if (styleDirections.length === 0) {
                styleDirections.push('Deliver a refreshed, photorealistic result that keeps the subject identical while showing clear styling changes.');
            }

            const combinedStylePrompt = styleDirections.join(' ');
            const nameParts: string[] = [];
            if (presetStyles.length > 0) {
                nameParts.push(presetStyles.map((style) => style.name).join(' + '));
            }
            if (selectedSticker) {
                nameParts.push(`${selectedSticker.name} sticker`);
            }
            const combinedStyleName = nameParts.length > 0
                ? nameParts.join(' + ')
                : referenceStyleImage
                    ? 'Reference Style'
                    : trimmedPrompt
                        ? 'Custom Prompt'
                        : 'AI Style';

            const referenceData = referenceStyleImage ? referenceStyleImage.split(',')[1] : undefined;
            const referenceMimeType = referenceStyleImage?.match(/:(.*?);/)?.[1];

            const newImageBase64 = await applyFaceStyle(
                base64Data,
                mimeType,
                combinedStylePrompt,
                gender,
                customPrompt,
                referenceData,
                referenceMimeType,
            );
            const newImageDataUrl = `data:${mimeType};base64,${newImageBase64}`;
            const cacheBuster = Date.now();
            const displayUrl = `${newImageDataUrl}#cache=${cacheBuster}`;
            setStyledImage({ raw: newImageDataUrl, display: displayUrl, createdAt: cacheBuster });
            setAppliedStyles([...presetStyles, ...stickerStyles]);

            addHistoryItem({
                originalImage,
                styledImage: displayUrl,
                styleName: combinedStyleName,
                timestamp: cacheBuster,
                styleIds,
                styleLabels: styleNames,
                customPrompt: trimmedPrompt || null,
                referenceStyleImage: referenceStyleImage ?? null,
                gender,
            });
            const processingEnd = Date.now();
            trackStyleApplied({
                styleIds,
                styleNames,
                hasReference: Boolean(referenceStyleImage),
                hasCustomPrompt: Boolean(trimmedPrompt),
                gender,
                processingTimeMs: processingStartRef.current ? processingEnd - processingStartRef.current : undefined,
                resultLabel: combinedStyleName,
            });
            setNotification({ message: 'Style applied successfully!', type: 'success' });
            creditSpent = false;
        } catch (err) {
            if (creditSpent) {
                addCredits(1);
                creditSpent = false;
            }

            if (err instanceof Error) {
                setError(`Error: ${err.message}`);
                setNotification({ message: `Error: ${err.message}`, type: 'error' });
            } else {
                setError("An unknown error occurred.");
                setNotification({ message: 'An unknown error occurred.', type: 'error' });
            }
        } finally {
            setIsLoading(false);
            processingStartRef.current = null;
        }
    }, [
        originalImage,
        setError,
        selectedStyles,
        selectedSticker,
        referenceStyleImage,
        customPrompt,
        resetShareAsset,
        spendCredits,
        setNotification,
        setStyledImage,
        addHistoryItem,
        gender,
        addCredits,
        setIsLoading,
        membershipTier,
    ]);

    const handleProcessImage = useCallback((event?: React.MouseEvent<HTMLButtonElement>) => {
        if (credits <= 0) {
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('facestyle:open-credit-modal', { detail: { origin: 'depleted' } }));
            }
            return;
        }
        if (isStarterOrGuest) {
            setShowProcessingUpsell(true);
            return;
        }
        checkTermsAndProceed(() => {
            void executeStyling();
        });
    }, [credits, isStarterOrGuest, checkTermsAndProceed, executeStyling]);

    const handleContinueWithFreeCredit = useCallback(() => {
        setShowProcessingUpsell(false);
        checkTermsAndProceed(() => {
            void executeStyling();
        });
    }, [checkTermsAndProceed, executeStyling]);

    const handleUpsellPurchaseClick = useCallback(() => {
        setShowProcessingUpsell(false);
        if (typeof window === 'undefined') {
            return;
        }
        const origin = credits <= 0 ? 'depleted' : 'default';
        window.dispatchEvent(new CustomEvent('facestyle:open-credit-modal', { detail: { origin } }));
    }, [credits]);

    const handleLuckyClick = useCallback(() => {
        if (!onLuckyStyles) {
            return;
        }
        onLuckyStyles({ hasOriginal: Boolean(originalImage) });
    }, [onLuckyStyles, originalImage]);


    useEffect(() => {
        if (!onRegisterApplyTrigger) {
            return;
        }
        onRegisterApplyTrigger(() => {
            handleProcessImage();
        });
    }, [onRegisterApplyTrigger, handleProcessImage]);

    const handleCameraClick = () => {
        checkTermsAndProceed(() => {
            setShowCamera(true);
        });
    };

    const handleCameraCapture = (imageDataUrl: string) => {
        setOriginalImage(imageDataUrl);
        setStyledImage(null);
        setError(null);
        setShowCamera(false);
        resetShareAsset();
        const base64Section = imageDataUrl.split(',')[1] ?? '';
        const estimatedBytes = base64Section ? Math.floor(base64Section.length * 0.75) : undefined;
        trackImageUpload({
            source: 'camera',
            fileType: imageDataUrl.match(/^data:(.*?);/)?.[1] ?? 'image/png',
            fileSizeBytes: estimatedBytes,
        });
    };

    const handleClearImage = () => {
        setOriginalImage(null);
        setStyledImage(null);
        setError(null);
        resetShareAsset();
    };

    const handleDownloadImage = useCallback(async () => {
        if (!styledImage) {
            return;
        }

        try {
            const watermarkedImage = await createWatermarkedImage(styledImage.raw);
            const link = document.createElement('a');
            link.href = watermarkedImage;
            link.download = `facestyle-${Date.now()}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (err) {
            console.error(err);
            setNotification({ message: 'Unable to download image right now. Please try again.', type: 'error' });
        }
    }, [styledImage, createWatermarkedImage, setNotification]);

    const getButtonText = () => {
        if (isLoading) return 'Styling...';
        if (!originalImage) return 'Upload a Photo';
        if (selectedStyles.length === 0 && !referenceStyleImage) return 'Select a Style or Reference';
        if (selectedStyles.length === 0 && referenceStyleImage) return 'Apply Reference Look (1 Credit)';
        const styleText = selectedStyles.length === 1 ? 'Style' : 'Styles';
        return `Apply ${selectedStyles.length} ${styleText} (1 Credit)`;
    }

    const handleAcceptTerms = () => {
        localStorage.setItem('termsAccepted', 'true');
        setShowTermsModal(false);
        if (pendingAction) {
            pendingAction();
        }
        setPendingAction(null);
    };

    const handleDeclineTerms = () => {
        setShowTermsModal(false);
        setPendingAction(null);
    };

    const shareDisabled = !styledImage || isUploadingShare;
    const discordInviteUrl = getDiscordInviteUrl();
    const handleBuyCredits = useCallback(() => {
        if (typeof window === 'undefined') {
            return;
        }
        const origin = credits <= 0 ? 'depleted' : 'default';
        window.dispatchEvent(new CustomEvent('facestyle:open-credit-modal', { detail: { origin } }));
    }, [credits]);
    const isLowOnCredits = credits <= 3;
    const creditStatusMessage = isLowOnCredits
        ? `Only ${credits} ${credits === 1 ? 'credit' : 'credits'} left - top up to keep styling.`
        : 'Limited-time offer: 10 credits for \u20B999 via secure Razorpay UPI checkout.';

    const handleLikeResult = useCallback(async () => {
        if (!user) {
            setNotification({ message: 'Sign in to like results and boost styles.', type: 'error' });
            return;
        }
        if (!styledImage) {
            setNotification({ message: 'Generate a look before liking it.', type: 'error' });
            return;
        }
        if (appliedStyles.length === 0) {
            setNotification({ message: 'No styles were applied to this image.', type: 'error' });
            return;
        }
        try {
            await Promise.all(
                appliedStyles.map((style) =>
                    db
                        .collection('styleLikes')
                        .doc(style.id)
                        .set({ count: firebase.firestore.FieldValue.increment(1), updatedAt: Date.now() }, { merge: true }),
                ),
            );
            setNotification({ message: 'Thanks! You boosted the applied styles.', type: 'success' });
        } catch (err) {
            console.error('Like result failed', err);
            setNotification({ message: 'Unable to like this result right now.', type: 'error' });
        }
    }, [appliedStyles, setNotification, styledImage, user]);

    const renderStickerOverlay = (target: 'original' | 'styled') => {
        if (!selectedSticker?.stickerAsset) {
            return null;
        }
        const hasBase = target === 'styled' ? styledImage : originalImage;
        if (!hasBase) {
            return null;
        }
        const horizontalClass =
            stickerPlacement === 'top-left'
                ? 'left-3 sm:left-4 md:left-5'
                : 'right-3 sm:right-4 md:right-5';
        return (
            <img
                src={selectedSticker.stickerAsset}
                alt={`${selectedSticker.name} sticker`}
                className={`pointer-events-none absolute top-3 sm:top-4 md:top-5 max-w-[34%] w-[26%] min-w-[78px] max-h-[34%] ${horizontalClass}`}
            />
        );
    };

    const renderTextOverlay = (target: 'original' | 'styled') => {
        const hasBase = target === 'styled' ? styledImage : originalImage;
        if (!hasBase || !resolvedOverlayText || !activeTextPreset) {
            return null;
        }
        const previewStyle: React.CSSProperties = {
            ...activeTextPreset.css,
            display: 'inline-block',
            textAlign: 'center',
            fontSize: `${overlayFontSize}px`,
            lineHeight: 1.2,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            maxWidth: '90%',
            color: overlayColor || activeTextPreset.css.color,
        };
        if (!previewStyle.padding && activeTextPreset.css.background) {
            previewStyle.padding = '10px 16px';
        }
        if (!previewStyle.borderRadius && activeTextPreset.css.background) {
            previewStyle.borderRadius = '14px';
        }
        return (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-end justify-center">
                <div className="mb-4 w-full px-4 text-center">
                    <span style={previewStyle}>{resolvedOverlayText}</span>
                </div>
            </div>
        );
    };

    const renderProcessingUpsell = () => {
        return (
            <div
                className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-start justify-center p-3 pt-10 sm:p-4 sm:pt-12"
                onClick={() => {
                    setShowProcessingUpsell(false);
                }}
            >
                <div
                    className="relative w-[92vw] max-w-[420px] overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 shadow-2xl shadow-amber-400/30 ring-2 ring-amber-300/40"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_18%_18%,rgba(248,180,0,0.14),transparent_36%),radial-gradient(circle_at_82%_12%,rgba(14,165,233,0.16),transparent_30%)]" />
                    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 via-pink-500 to-cyan-400" />
                    <div className="relative space-y-4 p-5 sm:p-6">
                        <div className="flex items-center justify-between gap-3">
                            <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-100">
                                Daily free run
                            </span>
                            <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-200/80">
                                <span>{credits} {credits === 1 ? 'credit' : 'credits'} left today</span>
                                <button
                                    type="button"
                                    aria-label="Close upgrade wizard"
                                    className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800/70 text-slate-200 transition hover:bg-slate-700 hover:text-white"
                                    onClick={() => {
                                        setShowProcessingUpsell(false);
                                    }}
                                >
                                    &times;
                                </button>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-2xl sm:text-3xl font-extrabold leading-snug text-white">
                                {isLastFreeCredit ? 'Last free credit — unlock everything' : 'Unlock premium styles + faster runs'}
                            </h3>
                            <p className="text-sm text-slate-300 sm:text-base">
                                {isLastFreeCredit
                                    ? 'You are on your final free run. Grab a pack to unlock the full style catalog, faster queues, and bonus layers on every apply.'
                                    : 'Buy credits to access exclusive looks, extra layers per process, and priority processing. Packs may include per-run limits—see pricing.'}
                            </p>
                            <button
                                type="button"
                                onClick={handleUpsellPurchaseClick}
                                className="w-full rounded-2xl bg-gradient-to-r from-amber-400 via-pink-500 to-cyan-400 px-4 py-3 text-base font-bold text-slate-950 shadow-xl shadow-amber-400/30 transition hover:brightness-110"
                            >
                                Buy credits · get premium access
                            </button>
                            <button
                                type="button"
                                onClick={() => requestNavigation('/packages')}
                                className="w-full rounded-2xl border border-amber-300/50 bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-100 transition hover:border-amber-200 hover:text-white"
                            >
                                View all credit packs
                            </button>
                            <button
                                type="button"
                                onClick={handleContinueWithFreeCredit}
                                className="w-full rounded-2xl border border-slate-600 bg-slate-900/80 px-4 py-3 text-sm font-semibold text-white transition hover:border-cyan-400 hover:text-cyan-100"
                            >
                                {isLastFreeCredit ? 'Use my last free credit' : 'Continue with today&apos;s free credit'}
                            </button>
                            <p className="text-center text-[12px] text-slate-400">
                                Free mode keeps limited style options and standard speed. Upgrade to explore the fuller catalog with your selected pack.
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    if (typeof window !== 'undefined') {
                                        window.open('https://facestyle.fun/pricing', '_blank');
                                    }
                                }}
                                className="mx-auto inline-flex items-center justify-center text-[12px] font-semibold text-amber-200 hover:text-white underline decoration-amber-300/60 decoration-2 underline-offset-4"
                            >
                                Know more
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    };


    return (
        <div className="bg-slate-950/60 border border-cyan-500/20 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl shadow-cyan-500/20 backdrop-blur-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                {isLoading && <Loader />}

                {/* Original Image */}
                <div ref={uploadPanelRef} className="flex flex-col items-center justify-center space-y-3">
                    <h3 className="text-lg font-semibold text-slate-300">Original</h3>
                    <div
                        className={`w-full aspect-square rounded-lg bg-slate-800 border-2 border-dashed flex items-center justify-center relative overflow-hidden transition-all ${highlightUpload
                            ? 'border-amber-300/80 ring-4 ring-amber-400/60 shadow-lg shadow-amber-400/30'
                            : 'border-slate-600'
                            }`}
                    >
                        {originalImage ? (
                            <>
                                <img src={originalImage} alt="Original" className="w-full h-full object-cover" />
                                {renderTextOverlay('original')}
                                <button
                                    onClick={handleClearImage}
                                    className="absolute top-2 right-2 p-2 bg-black/50 rounded-full text-white hover:bg-red-500 transition-all opacity-50 hover:opacity-100"
                                    aria-label="Remove image"
                                >
                                    <TrashIcon className="w-5 h-5" />
                                </button>
                            </>
                        ) : (
                            <div {...getRootProps()} className="w-full h-full flex flex-col items-center justify-center text-center p-4 cursor-pointer hover:bg-slate-700/50 transition-colors">
                                <input {...getInputProps()} />
                                <UploadIcon className="w-12 h-12 text-slate-500 mb-2" />
                                <p className="text-slate-400">
                                    {isDragActive ? 'Drop the image here...' : "Drag 'n' drop an image here, or click to select"}
                                </p>
                                <p className="text-xs text-slate-500 mt-1">PNG or JPG up to 10MB.</p>
                                <p className="text-xs text-slate-500">Use a clear, front-facing photo for the most realistic preview.</p>
                                <p className="text-xs text-slate-500">Your image stays private and is removed after styling.</p>
                            </div>
                        )}
                    </div>
                    {!originalImage && (
                        <button
                            onClick={handleCameraClick}
                            className="w-full flex items-center justify-center space-x-2 bg-slate-700 hover:bg-slate-600 text-slate-300 font-semibold py-3 px-4 rounded-lg transition-colors"
                        >
                            <CameraIcon className="w-5 h-5" />
                            <span>Use Camera</span>
                        </button>
                    )}
                </div>

                {/* Styled Image */}
                <div className="flex flex-col items-center justify-center space-y-3">
                    <h3 className="text-lg font-semibold text-slate-300">Styled</h3>
                    <div
                        ref={styledContainerRef}
                        className="w-full aspect-square rounded-lg bg-slate-800 border-2 border-slate-700 flex items-center justify-center text-slate-500 relative overflow-hidden"
                    >
                        {styledImage ? (
                            <>
                                <img src={styledImage.display} alt="Styled" className="w-full h-full object-cover" />
                                {renderStickerOverlay('styled')}
                                {renderTextOverlay('styled')}
                                <div className="absolute left-2 bottom-2 flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={handleFaceCardNavigation}
                                        className="inline-flex items-center gap-2 rounded-full bg-emerald-400/90 px-4 py-2 text-xs font-semibold text-slate-900 shadow-lg shadow-emerald-500/40 transition hover:bg-emerald-300"
                                    >
                                        Make Face Card
                                        <span aria-hidden="true" className="text-slate-900">→</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleBattleNavigation}
                                        className="inline-flex items-center gap-2 rounded-full bg-cyan-400/90 px-4 py-2 text-xs font-semibold text-slate-900 shadow-lg shadow-cyan-500/40 transition hover:bg-cyan-300"
                                    >
                                        <SwordsIcon className="w-3.5 h-3.5" />
                                        Enter Battle Arena
                                    </button>
                                </div>
                                <button
                                    onClick={handleDownloadImage}
                                    className="absolute top-2 right-2 p-2 bg-black/50 rounded-full text-white hover:bg-green-500 transition-all opacity-50 hover:opacity-100"
                                    aria-label="Download image"
                                >
                                    <DownloadIcon className="w-5 h-5" />
                                </button>
                            </>
                        ) : (
                            <span>Your styled image will appear here</span>
                        )}
                    </div>
                </div>
            </div>

            <div className="grid gap-3 md:grid-cols-[1fr_0.65fr]">
                <button
                    onClick={(e) => handleProcessImage(e)}
                    disabled={!canApply}
                    className="w-full py-4 text-lg font-bold bg-gradient-to-r from-cyan-500/90 to-sky-500/90 hover:from-cyan-500 hover:to-sky-500 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-cyan-500/40 disabled:shadow-none"
                >
                    {getButtonText()}
                </button>
                <div className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm text-slate-300">
                    <p className="font-semibold text-white">Quick tip</p>
                    <p>Upload a clear, front-facing photo. Layer dresses, hair, and backgrounds, then hit Apply to preview instantly.</p>
                </div>
            </div>

            <TextOverlayControls
                text={overlayText}
                onTextChange={setOverlayText}
                selectedPresetId={textPresetId}
                onPresetSelect={setTextPresetId}
                fontSize={overlayFontSize}
                onFontSizeChange={setOverlayFontSize}
                color={overlayColor}
                onColorChange={setOverlayColor}
            />

            {styledImage && (
                <div className="bg-slate-800/60 border border-slate-700 rounded-lg p-4 space-y-3">
                    <p className="text-sm font-semibold text-slate-200 text-center md:text-left">Share your new look</p>
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                        {isUploadingShare && (
                            <p className="w-full text-xs text-slate-400 text-center md:text-left">Preparing share link...</p>
                        )}
                        <button
                            type="button"
                            onClick={handleNativeShare}
                            disabled={shareDisabled}
                            className="px-4 py-2 text-sm font-semibold rounded-lg bg-cyan-600 text-white hover:bg-cyan-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Quick Share
                        </button>
                        <button
                            type="button"
                            onClick={handleFaceCardNavigation}
                            disabled={!styledImage}
                            className="px-4 py-2 text-sm font-semibold rounded-lg border border-emerald-400/60 bg-emerald-500/10 text-emerald-100 hover:border-emerald-300 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Make a Face Card
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleShareTo('twitter')}
                            disabled={shareDisabled}
                            className="px-4 py-2 text-sm font-semibold rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Share on X
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleShareTo('facebook')}
                            disabled={shareDisabled}
                            className="px-4 py-2 text-sm font-semibold rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Share on Facebook
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleShareTo('whatsapp')}
                            disabled={shareDisabled}
                            className="px-4 py-2 text-sm font-semibold rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Share on WhatsApp
                        </button>
                        <button
                            type="button"
                            onClick={handleCopyLink}
                            disabled={shareDisabled}
                            className="px-4 py-2 text-sm font-semibold rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Copy Link
                        </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="space-y-1">
                            <p className="text-[11px] font-semibold text-slate-300">Instagram</p>
                            <div className="grid grid-cols-1 gap-1">
                                <button
                                    type="button"
                                    onClick={() => void handlePlatformDownload('instagram-square')}
                                    disabled={!styledImage}
                                    className="rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Square 1080x1080
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void handlePlatformDownload('instagram-portrait')}
                                    disabled={!styledImage}
                                    className="rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Portrait 1080x1350
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void handlePlatformDownload('instagram-story')}
                                    disabled={!styledImage}
                                    className="rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Story 1080x1920
                                </button>
                            </div>
                        </div>
                        <div className="space-y-1">
                            <p className="text-[11px] font-semibold text-slate-300">Facebook</p>
                            <button
                                type="button"
                                onClick={() => void handlePlatformDownload('facebook-landscape')}
                                disabled={!styledImage}
                                className="rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                1200x630 Landscape
                            </button>
                        </div>
                        <div className="space-y-1">
                            <p className="text-[11px] font-semibold text-slate-300">Pinterest</p>
                            <button
                                type="button"
                                onClick={() => void handlePlatformDownload('pinterest-portrait')}
                                disabled={!styledImage}
                                className="rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                1000x1500 Portrait
                            </button>
                        </div>
                    </div>
                    <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-sm text-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-start gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                                <DiscordIcon className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="font-semibold text-white">Love your new look? Share it with our community!</p>
                                <p className="text-xs text-slate-300">🆕 Just launched. Be a founding member and drop your transformation feedback.</p>
                            </div>
                        </div>
                        <a
                            href={discordInviteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center rounded-full bg-indigo-500/90 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400"
                        >
                            Join Discord
                        </a>
                    </div>
                    <div className="flex items-center justify-center">
                        <button
                            type="button"
                            onClick={handleLikeResult}
                            className="inline-flex items-center gap-2 rounded-full border border-amber-400/70 bg-amber-500/15 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-amber-100 hover:bg-amber-500/25"
                        >
                            <span aria-hidden="true">★</span>
                            <span>Love this result</span>
                        </button>
                    </div>
                </div>
            )}

            {styledImage && (
                <section className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-200">Greeting card</p>
                            <h3 className="text-lg font-semibold text-white">Turn this selfie into a Nana Banana card</h3>
                            <p className="text-sm text-slate-300">
                                We will send this styled look to the greeting-card studio where you can pick an emotion, add custom text, and let AI rebuild the
                                scene with bold typography.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={handleFaceCardNavigation}
                            className="inline-flex items-center justify-center rounded-full bg-emerald-400/90 px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-emerald-500/40 transition hover:bg-emerald-300"
                        >
                            Make a greeting card
                        </button>
                    </div>
                </section>
            )}
            {referenceStyleImage && (
                <div className="flex items-center space-x-4 bg-slate-800/60 border border-slate-700 rounded-lg p-4">
                    <img src={referenceStyleImage} alt="Style reference" className="w-16 h-16 object-cover rounded-md border border-slate-600" />
                    <div>
                        <p className="text-sm font-semibold text-slate-200">Style reference selected</p>
                        <p className="text-xs text-slate-400">Only the hairstyle is mirrored from this reference image - your facial features stay the same.</p>
                    </div>
                </div>
            )}

            {affiliateStyles.length > 0 && (
                <div className="bg-slate-800/70 border border-amber-400/40 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-semibold text-amber-200">Shop this look</h3>
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-200/80">Affiliate</span>
                    </div>
                    <p className="text-xs text-slate-400">
                        Links may earn FaceStyle.fun a commission while keeping your price the same.
                    </p>
                    <div className="space-y-2">
                        {affiliateStyles.map((style) => (
                            <a
                                key={style.id}
                                href={style.affiliateUrl}
                                target="_blank"
                                rel="noopener noreferrer nofollow sponsored"
                                className="flex items-center justify-between rounded-lg border border-amber-400/40 bg-slate-900/40 px-3 py-2 text-sm font-semibold text-slate-100 transition-colors hover:border-amber-300 hover:text-white"
                            >
                                <span>{style.name}</span>
                                <span className="text-xs font-semibold text-amber-300">View</span>
                            </a>
                        ))}
                    </div>
                </div>
            )}

            {error && <p className="text-red-400 text-center font-medium">{error}</p>}

            <div className="grid gap-3 sm:grid-cols-[1.1fr_0.9fr]">
                <button
                    onClick={(e) => handleProcessImage(e)}
                    disabled={!canApply}
                    className="w-full py-4 text-lg font-bold bg-gradient-to-r from-cyan-500/90 to-sky-500/90 hover:from-cyan-500 hover:to-sky-500 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-cyan-500/40 disabled:shadow-none"
                >
                    {getButtonText()}
                </button>
                <button
                    type="button"
                    onClick={handleLuckyClick}
                    disabled={isLoading || !onLuckyStyles}
                    className="w-full py-4 text-base font-bold rounded-lg bg-gradient-to-r from-amber-400 via-rose-400 to-pink-500 text-slate-900 transition-all hover:brightness-110 shadow-lg shadow-amber-500/40 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Feeling lucky? Auto style me
                </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 sm:gap-3">
                <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-300">Instagram</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <button
                            type="button"
                            onClick={() => void handlePlatformDownload('instagram-square')}
                            disabled={!styledImage}
                            className="w-full rounded-lg border border-slate-600 bg-slate-800 px-2 py-2 text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Square 1080x1080
                        </button>
                        <button
                            type="button"
                            onClick={() => void handlePlatformDownload('instagram-portrait')}
                            disabled={!styledImage}
                            className="w-full rounded-lg border border-slate-600 bg-slate-800 px-2 py-2 text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Portrait 1080x1350
                        </button>
                        <button
                            type="button"
                            onClick={() => void handlePlatformDownload('instagram-story')}
                            disabled={!styledImage}
                            className="w-full rounded-lg border border-slate-600 bg-slate-800 px-2 py-2 text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Story 1080x1920
                        </button>
                    </div>
                </div>
                <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-300">Facebook</p>
                    <button
                        type="button"
                        onClick={() => void handlePlatformDownload('facebook-landscape')}
                        disabled={!styledImage}
                        className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        1200x630 Landscape
                    </button>
                </div>
                <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-300">Pinterest</p>
                    <button
                        type="button"
                        onClick={() => void handlePlatformDownload('pinterest-portrait')}
                        disabled={!styledImage}
                        className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-[11px] font-semibold text-slate-200 hover:border-cyan-400 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        1000x1500 Portrait
                    </button>
                </div>
            </div>
            <p className="text-[11px] text-slate-400 text-center sm:text-left">
                We spin up two gender-matched styles from hair, dresses, sunglasses, or necklaces and apply them instantly if your photo is loaded.
            </p>

            {curatedAffiliateProducts.length > 0 && (
                <div className="mt-4 space-y-4 rounded-3xl border border-amber-500/40 bg-gradient-to-br from-slate-900/80 via-slate-900/40 to-slate-900/80 p-5 shadow-2xl shadow-amber-500/10">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-base font-semibold text-white">Complete the look</p>
                            <p className="text-xs text-slate-300">Handpicked Amazon finds to match your new hairstyle.</p>
                        </div>
                        <span className="inline-flex items-center rounded-full border border-amber-400/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-200/90">
                            Amazon affiliate picks
                        </span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {curatedAffiliateProducts.map(product => (
                            <a
                                key={product.id}
                                href={product.url}
                                target="_blank"
                                rel="noopener noreferrer nofollow sponsored"
                                className="group flex flex-col gap-2 rounded-2xl border border-slate-700/60 bg-slate-900/60 p-4 transition hover:border-amber-300/70 hover:bg-slate-900"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-semibold text-white">{product.name}</p>
                                        <p className="mt-1 text-xs text-slate-300">{product.description}</p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <span className="rounded-full bg-amber-400/20 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-amber-200">
                                            {product.highlight}
                                        </span>
                                        <span className="rounded-full bg-sky-400/20 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-sky-200">
                                            {product.audience || 'All'}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between text-xs font-semibold text-cyan-300">
                                    <span className="flex items-center gap-1">
                                        <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
                                        {product.tagline}
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-sky-200 transition group-hover:text-white">
                                        <ShoppingSparkIcon className="h-4 w-4 text-amber-300" />
                                        Shop now
                                        <ArrowNortheastIcon className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                                    </span>
                                </div>
                            </a>
                        ))}
                    </div>
                    <p className="text-[10px] text-center text-slate-400">
                        As an Amazon Associate, FaceStyle.fun may earn from qualifying purchases -- your price stays the same.
                    </p>
                </div>
            )}

            {amazonCategoryRecommendations.length > 0 && (
                <div className="mt-4 space-y-3 rounded-3xl border border-cyan-500/30 bg-slate-900/70 p-5 shadow-2xl shadow-cyan-500/10">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-base font-semibold text-white">Explore related categories</p>
                            <p className="text-xs text-slate-300">Smart picks based on the styles you selected.</p>
                        </div>
                        <span className="inline-flex items-center rounded-full border border-cyan-400/60 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-cyan-200/90">
                            Amazon categories
                        </span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {amazonCategoryRecommendations.map(category => (
                            <a
                                key={category.key}
                                href={category.url}
                                target="_blank"
                                rel="noopener noreferrer nofollow sponsored"
                                className="group flex flex-col justify-between rounded-2xl border border-slate-700/60 bg-slate-950/40 p-4 transition hover:border-cyan-300/60 hover:bg-slate-900"
                            >
                                <div>
                                    <p className="text-sm font-semibold text-white">{category.label}</p>
                                    <p className="mt-1 text-xs text-slate-300">{category.description}</p>
                                </div>
                                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 group-hover:text-white">
                                    Browse category
                                    <ArrowNortheastIcon className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                                </span>
                            </a>
                        ))}
                    </div>
                    <p className="text-[10px] text-center text-slate-400">Links carry our Amazon affiliate tag for sunglasses, jewelry, and accessory finds.</p>
                </div>
            )}

            <div className="mt-4 space-y-2 text-center">
                <button
                    type="button"
                    onClick={handleBuyCredits}
                    className="group w-full overflow-hidden rounded-3xl shadow-xl shadow-orange-500/40 transition-transform md:hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                    <img
                        src={buyCreditsBanner}
                        alt="Buy credits now - 10 credits for INR 999. Secure payments via Razorpay UPI, cards, and wallets."
                        className="w-full object-cover"
                    />
                    <span className="sr-only">Buy credits now - open payment flow.</span>
                </button>
                <p className="text-xs font-semibold text-amber-200/90">{creditStatusMessage}</p>
            </div>
            {showProcessingUpsell && renderProcessingUpsell()}
            {showCamera && <CameraCapture onCapture={handleCameraCapture} onClose={() => setShowCamera(false)} />}
            {showTermsModal && <TermsModal onAccept={handleAcceptTerms} onDecline={handleDeclineTerms} />}
        </div>
    );
};

export default ImageProcessor;
