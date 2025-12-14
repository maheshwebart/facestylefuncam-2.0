import React, { useEffect, useMemo, useState } from 'react';
import { LEGAL_LINKS, LegalPath } from '../pages/legalContent';
import { LogoIcon, WhatsAppIcon } from './icons';
import { useAppState } from '../hooks/useAppState';
import { getWhatsAppLink, CONTACT_EMAIL } from '../utils/contactLinks';
import heroBanner from '../Banner/funstyle-banner.png';
import softLayersSample from '../images/Soft-layers-with-curtain-fringe.jpg';
import beardFadeSample from '../images/Beard-fade-plus-undercut-blend.jpg';
import glamMakeupSample from '../images/Glam-makeup-with-studio-lighting.jpg';
import { Style } from '../types';
import { STYLES_CONFIG } from '../styles';
import { hasAccessToTier } from '../utils/tierAccess';

interface HomepageSectionsProps {
  onNavigate?: (path: string) => void;
  onTryNow?: () => void;
  gender: 'female' | 'male';
  onGenderChange?: (gender: 'female' | 'male') => void;
  onApplySuggestions?: (styles: Style[], gender: 'female' | 'male') => void;
}

const GOOGLE_REVIEW_URL = 'https://g.page/r/CZHfURWq4jrFEAI/review';
const WHATSAPP_LINK = getWhatsAppLink();
const REVIEW_BUTTON_CLASS =
  'inline-flex items-center justify-center rounded-full bg-gradient-to-r from-slate-50 via-white to-slate-200 text-slate-900 font-semibold px-6 py-2 shadow-inner shadow-white/60 transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200';
const WHATSAPP_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-full border border-emerald-400/70 bg-emerald-500/10 px-5 py-2 text-sm font-semibold text-emerald-100 transition-colors hover:border-emerald-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300';
const BADGES = ['No download needed', 'Secure & private', 'Free credits to start'];
const TRY_NOW_CATEGORIES: Array<keyof typeof STYLES_CONFIG> = ['hairstyles', 'dresses', 'sunglasses', 'necklaces'];

const CameraIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M21 19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3l2-3h4l2 3h3a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
);

const SparkIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 2l1.7 4.5L18 8l-4.3 1.5L12 14l-1.7-4.5L6 8l4.3-1.5z" />
    <path d="M19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9z" />
    <path d="M5 14l.6 1.4L7 17l-1.4.6L5 20l-.6-1.4L3 17l1.4-.6z" />
  </svg>
);

const ShieldIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 3l7 4v5c0 5-3.5 9-7 9s-7-4-7-9V7z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);

const HERO_HIGHLIGHTS = [
  {
    icon: CameraIcon,
    title: 'Drag & drop selfie',
    detail: 'Studio-grade previews in under 20 seconds.',
  },
  {
    icon: SparkIcon,
    title: '40+ curated presets',
    detail: 'Layer hair, beards, accessories, and makeup.',
  },
  {
    icon: ShieldIcon,
    title: 'Privacy-first handling',
    detail: 'Images auto-delete after the session ends.',
  },
];

const FEATURE_STEPS = [
  {
    title: '1. Upload',
    description: 'Drop in a selfie or snap a quick photo to get started.',
    benefit: 'No account required - just you and your picture.',
  },
  {
    title: '2. Apply',
    description: 'Pick hairstyles, beards, makeup, or accessories in a tap.',
    benefit: 'Layer multiple looks or add your own prompt for more detail.',
  },
  {
    title: '3. Preview',
    description: 'See high-quality AI previews in seconds before committing to a look.',
    benefit: 'Compare side-by-side with your original to decide confidently.',
  },
  {
    title: '4. Share',
    description: 'Download or share instantly with friends for quick feedback.',
    benefit: 'Save to your history, download watermarked or clean outputs anytime.',
  },
];

const VALUE_POINTS = [
  {
    title: 'See your salon look before the appointment',
    description: 'Avoid guesswork and walk in knowing exactly how the cut, color, or beard trim will frame your face.',
  },
  {
    title: 'Experiment anywhere on any device',
    description: 'FaceStyle.fun is browser-based, mobile-ready, and needs no download - perfect for creators on the move.',
  },
  {
    title: 'Keep control of every photo',
    description: 'Uploads process securely and are removed after your session, so only you decide what gets saved or shared.',
  },
];

const SOCIAL_PROOF = [
  {
    headline: '"I previewed four cuts in minutes and skipped a regretful chop."',
    detail: 'Priya, Chennai - marketing lead',
    takeaway: 'Layered lob selected after trying shag and bob variations.',
  },
  {
    headline: '"Clients now see beard styles before stepping into my chair."',
    detail: 'Miguel, freelance barber',
    takeaway: 'Uploads reference looks and shares previews via WhatsApp.',
  },
  {
    headline: '"Great for creators - fast promos without scheduling a shoot."',
    detail: 'Aisha, lifestyle influencer',
    takeaway: 'Builds seasonal looks with accessories, makeup, and backgrounds.',
  },
];

const SAMPLE_SHOWCASE = [
  {
    title: 'Soft layers with curtain fringe',
    before: 'Shoulder-length natural hair without layers.',
    after: 'Layered lob with curtain fringe and warm highlights.',
    note: 'Adds movement and elongates round face shapes.',
    image: softLayersSample,
  },
  {
    title: 'Beard fade plus undercut blend',
    before: 'Short stubble with grown-out sides.',
    after: 'Clean mid-fade, defined beard lines, and sharper jaw contour.',
    note: 'Great for professional headshots and content shoots.',
    image: beardFadeSample,
  },
  {
    title: 'Glam makeup with studio lighting',
    before: 'Everyday makeup with neutral background.',
    after: 'Bold eye makeup, soft gloss, and cinematic background lighting.',
    note: 'Ideal for influencers building seasonal campaign looks.',
    image: glamMakeupSample,
  },
];

const BLOG_STEPS = [
  {
    title: 'Find your style anchor',
    detail:
      'Pick one element that is always "you" (white sneakers, minimal black watch, rolled sleeves, pastel kurtas, clean chinos, or stud earrings) and build every experiment around it.',
  },
  {
    title: 'Use the One Wow Rule',
    detail:
      'Only one bold item per outfit: patterned blazer, bright dupatta or scarf, colored loafers, textured skirt, or statement earrings. Keep everything else calm to avoid visual noise.',
  },
  {
    title: 'Base + accent colors',
    detail:
      'Bases: black, white, grey, navy, beige, tan, olive. Accents: mustard, rust, teal, emerald, blush, maroon, lavender. Try navy + white + mustard strap, beige + rust loafers, or black + grey + emerald scarf.',
  },
  {
    title: 'Texture and small details',
    detail:
      'Swap flat cotton for linen or Oxford weaves, add tweed or knit blazers, braided belts, or canvas bags with leather trim. For Indian fits, go tonal woven kurtas, subtle embroidery, and smart sandals/loafers.',
  },
  {
    title: 'Theme your weekdays',
    detail:
      'Mon Power (blazer, darker tones), Tue Texture (linen/knits), Wed Color Pop (neutral + one accent), Thu Pattern (stripes/checks/micro prints), Fri Easy (clean denim/chinos + sneakers).',
  },
  {
    title: 'Test safely with AI try-ons',
    detail:
      'Upload a selfie, try hairstyles, accessories, or fusion looks, save 3-4 winners, then take only the best ideas to your wardrobe or salon.',
  },
];

const BLOG_IMAGES = [
  { src: '/blog/blog-office-creative-lead.png', caption: 'One bold "wow" with calm basics' },
  { src: '/blog/blog-office-team.png', caption: 'Smart-casual team energy' },
  { src: '/blog/blog-office-palette.png', caption: 'Base + accent color recipes' },
  { src: '/blog/blog-office-pattern-blazer.png', caption: 'Pattern day without the noise' },
  { src: '/blog/blog-office-wardrobe.png', caption: 'Start with your anchor piece' },
  { src: '/blog/blog-office-basics.png', caption: 'Simple anchors you can repeat' },
  { src: '/blog/blog-office-texture.png', caption: 'Texture swaps that stay office-safe' },
];

const BLOG_CHALLENGE = [
  { day: 'Day 1 - Accessory Upgrade', detail: 'Add one interesting piece: watch, bracelet, earrings, scarf, or belt.' },
  { day: 'Day 2 - Swap a Neutral', detail: 'Trade your usual black/grey for beige, navy, olive, or tan.' },
  { day: 'Day 3 - Bring in Texture', detail: 'Wear linen, knit, jacquard, tweed, or a ribbed top.' },
  { day: 'Day 4 - One Wow', detail: 'Keep the outfit simple and add one strong wow (blazer, shoes, patterned dupatta).' },
  { day: 'Day 5 - Pattern Day', detail: 'Add stripes, checks, or a subtle print; keep everything else minimal.' },
  { day: 'Day 6 - Weekend Experiment', detail: 'Push your comfort zone on an off day to test bolder ideas.' },
  { day: 'Day 7 - AI Planning', detail: 'Upload a selfie, test 2-3 new office looks, and save the winners.' },
];

const BLOG_CHECKLIST = [
  { label: 'Commute test', note: 'Walk, sit, and climb stairs comfortably.' },
  { label: 'Sitting test', note: 'Nothing rides up, pulls, or gapes when you sit.' },
  { label: 'Meeting test', note: 'Would you feel confident across from your manager or client?' },
  { label: 'Noise test', note: 'Only one loud thing (color, print, accessories, or shoes) at a time.' },
  { label: 'Photo test', note: 'Take a selfie in good light—okay to use as a profile photo?' },
];

const FACE_CARD_EMOTIONS = [
  {
    id: 'happy',
    label: 'Happy',
    useWhen: 'Feeling good or sharing a fun moment.',
    templates: [
      'Feeling extra happy today.',
      'This smile is 100 percent real.',
      'Tiny moment, big happiness.',
      'Saving this happy face for tough days.',
      'Joy level: off the charts today.',
    ],
  },
  {
    id: 'proud',
    label: 'Proud',
    useWhen: 'Achievement and small wins.',
    templates: [
      'Quietly proud of how far I have come.',
      'Not perfect, but definitely progressing.',
      'Dear {name}, you should be proud of yourself today.',
      'Little win. Big boost. Proud of this version of me.',
      'I did that. And I am proud.',
    ],
  },
  {
    id: 'love',
    label: 'Love',
    useWhen: 'Family, partners, or close friends.',
    templates: [
      'This smile has a lot of your love in it, {name}.',
      'Some faces are special. Yours is my favorite.',
      'Thank you for making my world softer, {name}.',
      'Love looks a lot like this moment.',
      'My heart is full and my face is glowing.',
    ],
  },
  {
    id: 'thank-you',
    label: 'Thank You',
    useWhen: 'Appreciation and support.',
    templates: [
      'Thank you, {name}. You have no idea how much this means.',
      'Grateful for the people who make me smile like this.',
      'Your kindness shows on my face today.',
      'A small thank you for a big impact.',
      'My smile today is sponsored by your support, {name}.',
    ],
  },
  {
    id: 'sorry',
    label: 'Sorry',
    useWhen: 'Repairing relationships and owning mistakes.',
    templates: [
      'I am really sorry, {name}. I want to make it right.',
      'My heart feels heavy. I hope we can talk.',
      'I messed up. I am not running away from it.',
      'This is my honest face, saying I am sorry.',
      'I value you more than my ego. Can we reset?',
    ],
  },
  {
    id: 'support',
    label: 'I am with you',
    useWhen: 'Friends in tough times.',
    templates: [
      '{name}, I am right here with you.',
      'You do not have to go through this alone.',
      'One step at a time. I am cheering for you.',
      'When things feel heavy, lean on me.',
      'You are stronger than this moment. I believe in you.',
    ],
  },
  {
    id: 'motivation',
    label: 'You Got This',
    useWhen: 'Goals, challenges, or new beginnings.',
    templates: [
      'Dear future me, we got this.',
      'Tired, but not giving up.',
      '{name}, trust yourself a little more.',
      'Small steps, big direction. Keep moving.',
      'This is what I will not quit looks like.',
    ],
  },
  {
    id: 'missing-you',
    label: 'Missing You',
    useWhen: 'Long distance and family away.',
    templates: [
      'Thinking of you more than usual today, {name}.',
      'Wish you were here in this moment.',
      'This smile is missing one person: you.',
      'Our memories are keeping me warm today.',
      'Far in distance, close in heart.',
    ],
  },
  {
    id: 'congrats',
    label: 'Congrats',
    useWhen: 'Promotions, birthdays, or milestones.',
    templates: [
      'You did it, {name}! So proud of you.',
      'Here is to your hard work paying off.',
      'Celebrating you from my side of the screen.',
      'New milestone unlocked. Many more to go.',
      'Cheers to your win, big or small.',
    ],
  },
  {
    id: 'fun',
    label: 'Just for Fun',
    useWhen: 'Light-hearted, silly, or meme-ish.',
    templates: [
      'Mood: zero logic, full vibes.',
      'Face: 100 percent unfiltered chaos.',
      'If overthinking had a face, this would be it.',
      'Powered by coffee and questionable decisions.',
      'Sending you one unit of random happiness.',
    ],
  },
  {
    id: 'check-in',
    label: 'Check-In',
    useWhen: 'Starting conversations or gentle outreach.',
    templates: [
      'Hey {name}, just checking in on you. How is your heart?',
      'No big reason. Just wanted to say hi.',
      'If you need to talk, I am here. No judgment.',
      'Sometimes we just need someone to ask, how are you really?',
      'Sharing this face to say: you matter. {your_text}',
    ],
  },
];


type TierId = 'starter' | 'pro' | 'elite';

export const TIER_COLUMNS: Array<{ id: TierId; label: string; blurb: string; highlight?: boolean }> = [
  { id: 'starter', label: 'Starter', blurb: 'Free try-ons & 2 layered styles' },
  { id: 'pro', label: 'Pro', blurb: 'Advanced filters (40%) + HD' },
  { id: 'elite', label: 'Elite', blurb: 'All filters + VIP express', highlight: true },
];

type TierFeatureRow = {
  feature: string;
  helper?: string;
} & Record<TierId, boolean | string>;

export const TIER_FEATURES: TierFeatureRow[] = [
  { feature: 'Transformation history', starter: 'Limited (3)', pro: 'Full', elite: 'Full + export' },
  { feature: 'Download quality', starter: 'Medium', pro: 'HD', elite: 'Ultra HD / 4K' },
  { feature: 'Ad-free experience', starter: false, pro: true, elite: true },
  { feature: 'Priority generation speed', starter: false, pro: true, elite: '⚡ Ultra-fast queue' },
  { feature: 'Save preset looks', starter: false, pro: '3 presets', elite: '10 presets' },
  { feature: 'Compare before/after', starter: true, pro: true, elite: true },
  { feature: 'Before/after slider export', starter: false, pro: false, elite: true },
  {
    feature: 'Simultaneous style layers',
    helper: 'How many presets you can stack per apply event',
    starter: '2 styles per run',
    pro: 'Unlimited',
    elite: 'Unlimited',
  },
  {
    feature: 'Advanced filters (de-aging, tone, cinema)',
    starter: false,
    pro: '40% of library',
    elite: 'All filters',
  },
  {
    feature: 'Billing model',
    helper: 'One-time payment / pay-as-you-go for each tier',
    starter: 'Free + pay as you go',
    pro: 'One-time pack',
    elite: 'One-time pack',
  },
];

export const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const FAQ_ITEMS = [
  {
    question: 'How do I choose the best AI hairstyle?',
    answer:
      'Match styles to your face shape: longer layers soften angular faces, while textured cuts add volume to round faces. Generate a few angles, then compare them in the history drawer before booking your appointment.',
  },
  {
    question: 'Is it safe to upload my photo?',
    answer:
      'Yes. FaceStyle.fun processes uploads in a secure environment and deletes images once your preview is generated. You keep full control of what you download, store, or discard.',
  },
  {
    question: 'What makes FaceStyle.fun different from other AI hairstyle apps?',
    answer:
      'We focus on realistic lighting, salon-ready references, and privacy-first handling. You see true-to-life results, can add make-up or accessories, and we never train on your images.',
  },
  {
    question: 'Can I try styles on mobile?',
    answer:
      'Absolutely. Open the site on your phone, snap a quick selfie with the in-app camera, and apply styles with the same features available on desktop.',
  },
];

const POLICY_SUMMARIES: Partial<Record<LegalPath, string>> = {
  '/how-to-use': 'Step-by-step guide for first-time users.',
  '/privacy-policy': 'Learn exactly how we safeguard your data.',
  '/terms': 'Understand the rules that keep FaceStyle.fun fair.',
  '/cancellation-refund': 'See when refunds apply for credits or plans.',
  '/shipping-delivery': 'Clarifies that styling results are delivered digitally.',
};

const CONTACT = {
  email: CONTACT_EMAIL,
  location: 'Based in Chennai, India - serving a global community.',
};

const HomepageSections: React.FC<HomepageSectionsProps> = ({ onNavigate, onTryNow, gender, onGenderChange, onApplySuggestions }) => {
  const { membershipTier } = useAppState();
  const [tryNowSeed, setTryNowSeed] = useState(() => Math.random());
  const [selectedTryNowIds, setSelectedTryNowIds] = useState<string[]>([]);
  const handlePolicyClick = (event: React.MouseEvent<HTMLAnchorElement>, path: LegalPath) => {
    if (!onNavigate) {
      return;
    }
    event.preventDefault();
    onNavigate(path);
  };

  const handleTipsClick = () => {
    if (onNavigate) {
      onNavigate('/style-tips');
    }
  };

  const handleTryNow = () => {
    if (onTryNow) {
      onTryNow();
    }
  };

  const handleFaceCardLink = () => {
    if (onNavigate) {
      onNavigate('/face-card');
    } else {
      window.location.href = '/face-card';
    }
  };

  const shuffleList = <T,>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);

  const tryNowSuggestions = useMemo(() => {
    // Dependency on tryNowSeed forces a refresh when users shuffle.
    return TRY_NOW_CATEGORIES.map((key) => {
      const category = STYLES_CONFIG[key];
      const filtered =
        category?.styles.filter(
          (style) =>
            (!style.gender || style.gender === gender || style.gender === 'unisex') &&
            hasAccessToTier(membershipTier, style.tier),
        ) ?? [];
      return {
        key,
        title: category?.title ?? key,
        picks: shuffleList(filtered).slice(0, 2),
      };
    }).filter((entry) => entry.picks.length > 0);
  }, [gender, membershipTier, tryNowSeed]);

  const quickApplyPair = useMemo(
    () => tryNowSuggestions.flatMap((group) => group.picks.slice(0, 1)).slice(0, 2),
    [tryNowSuggestions],
  );

  const handleTryNowGenderChange = (value: 'female' | 'male') => {
    if (gender === value) {
      return;
    }
    onGenderChange?.(value);
  };

  const handleShuffleSuggestions = () => {
    setTryNowSeed(Math.random());
  };

  const handleApplyQuickPair = () => {
    const selected = tryNowSuggestions
      .flatMap((group) => group.picks)
      .filter((style) => selectedTryNowIds.includes(style.id));
    const stylesToApply = selected.length > 0 ? selected : quickApplyPair;
    if (stylesToApply.length === 0) {
      return;
    }
    onApplySuggestions?.(stylesToApply, gender);
    onTryNow?.();
  };

  const toggleTryNowPick = (styleId: string) => {
    setSelectedTryNowIds((prev) => {
      if (prev.includes(styleId)) {
        return prev.filter((id) => id !== styleId);
      }
      if (prev.length >= 2) {
        return [prev[1] ?? prev[0], styleId].filter(Boolean) as string[];
      }
      return [...prev, styleId];
    });
  };

  const availablePickIds = useMemo(
    () => new Set(tryNowSuggestions.flatMap((group) => group.picks.map((style) => style.id))),
    [tryNowSuggestions],
  );

  const faceCardHero = FACE_CARD_EMOTIONS[0];
  const faceCardGrid = FACE_CARD_EMOTIONS.slice(1);

  const handleFaceCardShare = async () => {
    const shareUrl = `${window.location.origin}/face-card`;
    const shareData = {
      title: 'Face Card | FaceStyle.fun',
      text: 'Build a Face Card from your AI selfie and share it in seconds.',
      url: shareUrl,
    };
    try {
      if (navigator.share && typeof navigator.share === 'function') {
        await navigator.share(shareData);
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
    } catch (error) {
      console.error('Face card share failed', error);
    }
  };

  React.useEffect(() => {
    setSelectedTryNowIds((prev) => prev.filter((id) => availablePickIds.has(id)));
  }, [availablePickIds]);

  return (
    <div className="space-y-14 mb-12">
      <section className="bg-slate-800/60 border border-slate-700 rounded-3xl px-6 py-8 sm:px-10 sm:py-12 shadow-lg shadow-cyan-500/5 overflow-hidden">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] items-center">
            <div className="space-y-6 text-lg leading-relaxed text-slate-300">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <LogoIcon className="h-12 w-12 flex-shrink-0 drop-shadow-[0_12px_26px_rgba(54,197,229,0.26)]" />
                <div className="space-y-0.5">
                  <p className="text-base font-semibold text-white leading-none">
                    FaceStyle<span className="text-cyan-200">.fun</span>
                  </p>
                  <p className="text-[11px] font-medium uppercase tracking-[0.45em] text-cyan-200/70">
                    Instant AI hairstyle previews
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-cyan-300">
                <SparkIcon className="h-4 w-4" />
                AI hairstyle studio
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold text-white">
                Preview every cut, color, or beard before you book the chair
              </h1>
              <p className="text-base sm:text-lg text-slate-300">
                FaceStyle.fun transforms a single selfie into salon-ready inspo boards. Experiment with haircuts, fades, makeup, and accessories,
                then save your favorites for stylists, clients, or content drops.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                {HERO_HIGHLIGHTS.map(({ icon: Icon, title, detail }) => (
                  <div key={title} className="flex items-start gap-3 rounded-xl border border-slate-700/70 bg-slate-900/70 px-4 py-3">
                    <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-cyan-500/15 text-cyan-300">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-white">{title}</p>
                      <p className="text-xs text-slate-400 leading-relaxed">{detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <button
                type="button"
                onClick={handleTryNow}
                className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-6 py-3 text-base font-semibold text-slate-900 transition-all hover:bg-cyan-400 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                Try Your First Style - Free Credits
              </button>
              <button
                type="button"
                onClick={handleTipsClick}
                className="inline-flex items-center justify-center rounded-full border border-slate-600 px-6 py-3 text-base font-semibold text-slate-200 transition-all hover:text-white hover:border-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                Browse AI Styling Tips
              </button>
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {BADGES.map((badge) => (
                <span key={badge} className="inline-flex items-center gap-2 rounded-full border border-slate-600 px-4 py-1 bg-slate-900/60">
                  <SparkIcon className="h-3 w-3 text-cyan-300" />
                  {badge}
                </span>
              ))}
            </div>
            <div className="rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-4 sm:px-5 sm:py-5 space-y-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-500/15 text-cyan-300">
                    <SparkIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-base font-semibold text-white">Enjoyed your style transformation? Share your thoughts on Google!</p>
                    <p className="text-sm text-slate-400">Review build trust and unlock more payments from new vistors.</p>
                  </div>
                </div>
                <a
                  href={GOOGLE_REVIEW_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={REVIEW_BUTTON_CLASS}
                >
                  Leave a Google Review
                </a>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-400">
                <div className="flex items-center gap-3">
                  <img
                    src="/trust/google-review-qr.png"
                    alt="Scan to review FaceStyle.fun on Google"
                    className="h-14 w-14 rounded-xl border border-white/50 bg-white/95 p-1"
                    loading="lazy"
                  />
                  <span>Scan the QR or tap the button to drop a quick FaceStyle.fun review.</span>
                </div>
                <a
                  href={WHATSAPP_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={WHATSAPP_BUTTON_CLASS}
                >
                  <WhatsAppIcon className="h-4 w-4 text-emerald-300" />
                  Chat on WhatsApp
                </a>
              </div>
            </div>
          </div>
          <div className="relative">
            <div className="absolute inset-0 rounded-3xl bg-cyan-500/20 blur-3xl" />
            <div className="relative overflow-hidden rounded-3xl border border-slate-700/80 bg-slate-900/80 shadow-xl shadow-slate-950/30">
              <img
                src={heroBanner}
                alt="FaceStyle Fun hero banner showcasing AI hairstyle previews"
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <div className="absolute left-4 top-4 rounded-full bg-slate-900/80 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-cyan-300">
                New looks in 20s
              </div>
              <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-slate-900/80 px-4 py-3 text-sm text-slate-200 shadow-lg shadow-slate-950/40">
                "I tried four cuts before my appointment, picked the winner, and walked in with confidence." - Kavya, UX Designer
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden rounded-3xl border-2 border-cyan-400/60 bg-slate-900/80 p-6 sm:p-8 shadow-2xl shadow-cyan-500/15">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-fuchsia-500/5 to-sky-400/10 blur-[90px]" />
        <div className="relative space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-cyan-400 px-4 py-1 text-[11px] font-extrabold uppercase tracking-[0.28em] text-slate-900 shadow-lg shadow-cyan-500/50">
                Try now
              </span>
              <div>
                <p className="text-lg font-semibold text-white">Instant looks, zero decision fatigue</p>
                <p className="text-sm text-cyan-100/80">Curated duos from hair, dresses, sunglasses, and necklaces—refreshes every visit.</p>
                <p className="text-xs text-slate-300 mt-1">Flow: Pick 1-2 (tap to highlight) → Shuffle if needed → Upload selfie → Apply.</p>
              </div>
            </div>
            <div className="inline-flex rounded-full border border-cyan-400/50 bg-slate-800/70 p-1 shadow-inner shadow-cyan-500/10">
              <button
                type="button"
                onClick={() => handleTryNowGenderChange('female')}
                className={`px-4 py-2 text-xs font-semibold rounded-full transition-all ${
                  gender === 'female'
                    ? 'bg-cyan-400 text-slate-900 shadow-lg shadow-cyan-400/50'
                    : 'text-cyan-100 hover:text-white hover:bg-slate-700/60'
                }`}
              >
                Female
              </button>
              <button
                type="button"
                onClick={() => handleTryNowGenderChange('male')}
                className={`px-4 py-2 text-xs font-semibold rounded-full transition-all ${
                  gender === 'male'
                    ? 'bg-cyan-400 text-slate-900 shadow-lg shadow-cyan-400/50'
                    : 'text-cyan-100 hover:text-white hover:bg-slate-700/60'
                }`}
              >
                Male
              </button>
            </div>
          </div>
          <p className="text-sm text-slate-200">
            These presets match your subject; switch gender or shuffle for new inspo. Grab two, then hop into the editor—no scrolling needed.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {tryNowSuggestions.map((group) => (
              <div
                key={group.key}
                className="rounded-2xl border border-cyan-400/30 bg-slate-900/80 p-4 backdrop-blur-sm shadow-lg shadow-cyan-500/10"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-white">{group.title}</p>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-cyan-200">2 picks</span>
                </div>
                <div className="mt-3 space-y-2">
                  {group.picks.map((style) => {
                    const Icon = style.icon;
                    const isActive = selectedTryNowIds.includes(style.id);
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => toggleTryNowPick(style.id)}
                        className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-sm text-left shadow-inner shadow-black/20 transition ${
                          isActive
                            ? 'border-cyan-400/80 bg-cyan-500/10 text-white shadow-cyan-500/30'
                            : 'border-slate-700/60 bg-slate-800/70 text-slate-100 hover:border-cyan-400/60'
                        }`}
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-200">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="line-clamp-1">{style.name}</span>
                        <span className="ml-auto text-[10px] font-semibold uppercase tracking-wide text-cyan-200/80">
                          {isActive ? 'Selected' : 'Tap to pick'}
                        </span>
                      </button>
                    );
                  })}
                  {group.picks.length === 0 && (
                    <p className="text-xs text-slate-400">No picks for this subject yet.</p>
                  )}
                </div>
              </div>
            ))}
            {tryNowSuggestions.length === 0 && (
              <div className="rounded-2xl border border-dashed border-cyan-400/40 bg-slate-900/70 p-4 text-sm text-slate-200">
                No quick picks for this subject. Switch subjects or click shuffle to refresh.
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleApplyQuickPair}
              disabled={quickApplyPair.length === 0}
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-cyan-500 to-sky-500 px-6 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-500/40 transition-all hover:from-cyan-400 hover:to-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Apply selected picks
            </button>
            <button
              type="button"
              onClick={handleShuffleSuggestions}
              className="inline-flex items-center justify-center rounded-full border border-cyan-400/60 px-5 py-2 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/10"
            >
              Shuffle suggestions
            </button>
            <button
              type="button"
              onClick={handleTryNow}
              className="inline-flex items-center justify-center rounded-full border border-slate-600 px-5 py-2 text-sm font-semibold text-slate-200 transition hover:border-cyan-400"
            >
              Upload my selfie
            </button>
            <button
              type="button"
              onClick={handleFaceCardLink}
              className="inline-flex items-center justify-center rounded-full border border-emerald-400/60 px-5 py-2 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/10"
            >
              Create a Face Card
            </button>
          </div>
        </div>
      </section>

      <section className="bg-slate-900/40 border border-slate-800 rounded-2xl p-8 sm:p-10">
        <div className="space-y-4 mb-8 text-slate-300">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-400/90">Start in minutes</p>
          <h2 className="text-2xl font-semibold text-white">How FaceStyle.fun Works</h2>
          <p>
            Every preview follows a simple flow designed to keep you moving from idea to finished look quickly. Each step is lightweight,
            mobile-friendly, and built to guide first-time users without overwhelming them.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {FEATURE_STEPS.map((step) => (
            <div key={step.title} className="bg-slate-800/60 border border-slate-700 rounded-xl p-6 transition-transform hover:-translate-y-1 hover:border-cyan-500/60">
              <h3 className="text-xl font-semibold text-cyan-400 mb-2">{step.title}</h3>
              <p className="text-slate-300 text-sm leading-relaxed">{step.description}</p>
              <p className="mt-3 text-sm text-slate-400">{step.benefit}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-4">
          <button
            type="button"
            onClick={handleTryNow}
            className="rounded-full border border-cyan-500/70 px-6 py-2 text-sm font-semibold text-cyan-200 transition-all hover:bg-cyan-500/10"
          >
            Upload a Photo Now
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('/how-to-use')}
            className="rounded-full border border-slate-600 px-6 py-2 text-sm font-semibold text-slate-200 transition-all hover:border-cyan-300"
          >
            View the full walkthrough
          </button>
        </div>
      </section>

      <section className="bg-slate-900/50 border border-slate-800 rounded-2xl p-8 sm:p-10">
        <div className="space-y-4 mb-8 text-slate-300">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-400/90">Preview examples</p>
          <h2 className="text-2xl font-semibold text-white">See sample before and after stories</h2>
          <p>
            These quick case studies show how FaceStyle.fun tweaks lighting, layers, and accessories to create high-impact transformations.
            Use them as inspiration, then upload your own photo to create a personalized before and after set.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_SHOWCASE.map((sample) => (
            <div key={sample.title} className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900/80 shadow-lg shadow-slate-950/20">
              <div className="relative h-48 sm:h-56">
                <img
                  src={sample.image}
                  alt={`${sample.title} preview`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent px-5 py-4">
                  <h3 className="text-base font-semibold text-white">{sample.title}</h3>
                  <p className="text-xs text-slate-300">{sample.note}</p>
                </div>
              </div>
              <div className="space-y-4 p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                  <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-400">Before</p>
                    <p className="mt-1 text-sm text-slate-300 leading-relaxed">{sample.before}</p>
                  </div>
                  <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-4">
                    <p className="text-xs font-semibold uppercase text-cyan-300">After</p>
                    <p className="mt-1 text-sm text-slate-200 leading-relaxed">{sample.after}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleTryNow}
                  className="inline-flex items-center justify-center rounded-full border border-cyan-500/60 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-cyan-200 transition-all hover:bg-cyan-500/10"
                >
                  Recreate this look
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-8">
          <button
            type="button"
            onClick={handleTryNow}
            className="rounded-full border border-cyan-500/70 px-6 py-2 text-sm font-semibold text-cyan-200 transition-all hover:bg-cyan-500/10"
          >
            Generate your own before and after
          </button>
        </div>
      </section>

      <section className="bg-slate-900/50 border border-slate-800 rounded-2xl p-8 sm:p-10">
        <div className="space-y-4 mb-8 text-slate-300">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-400/90">See the difference</p>
          <h2 className="text-2xl font-semibold text-white">Real users, real confidence</h2>
          <p>
            Creators, stylists, and everyday users rely on FaceStyle.fun to rehearse their next look, gather feedback, and avoid expensive surprises.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SOCIAL_PROOF.map((item) => (
            <div key={item.headline} className="bg-slate-800/60 border border-slate-700 rounded-xl p-6 space-y-3">
              <p className="text-base font-semibold text-white leading-relaxed">{item.headline}</p>
              <p className="text-sm text-slate-400">{item.detail}</p>
              <p className="text-sm text-slate-300 italic">{item.takeaway}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-900/50 border border-slate-800 rounded-2xl p-8 sm:p-10">
        <div className="space-y-4 mb-6 text-slate-300">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-400/90">New on the blog</p>
          <h2 className="text-2xl font-semibold text-white">Creative office outfits without feeling overdressed</h2>
          <p>
            If weekday looks feel like copy-paste, this guide adds safe creativity: keep your style anchor, pick one "wow", play with base + accent colors, and
            rehearse everything in FaceStyle.fun before you shop or book a haircut.
          </p>
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {BLOG_STEPS.map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-700 bg-slate-800/60 p-4 shadow-inner shadow-slate-950/20 transition-transform hover:-translate-y-1"
                >
                  <p className="text-sm font-semibold text-cyan-200">{item.title}</p>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="relative overflow-hidden rounded-2xl border border-cyan-500/40 bg-slate-900/70 shadow-xl shadow-cyan-500/20">
            <img
              src={BLOG_IMAGES[0].src}
              alt={BLOG_IMAGES[0].caption}
              className="h-full w-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent p-5 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-200">Office style guide</p>
              <h3 className="text-xl font-semibold text-white">One wow + your anchor = confident weekday looks</h3>
              <p className="text-sm text-slate-200">Preview tweaks with AI before you cut, color, or shop.</p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleTipsClick}
                  className="rounded-full border border-cyan-400/70 bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-500/20"
                >
                  Read the full guide
                </button>
                <button
                  type="button"
                  onClick={handleTryNow}
                  className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-cyan-400"
                >
                  Try it with your photo
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-8">
          <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-cyan-200">7-day mini challenge</p>
              <span className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Start tomorrow</span>
            </div>
            <div className="space-y-2">
              {BLOG_CHALLENGE.map((item) => (
                <div key={item.day} className="flex gap-3 rounded-xl bg-slate-900/70 border border-slate-700 px-3 py-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-cyan-300">{item.day}</span>
                  <p className="text-sm text-slate-200">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-5 space-y-3">
            <p className="text-sm font-semibold text-cyan-200">Quick "is this office-safe?" checklist</p>
            <p className="text-sm text-slate-300">Run through this before the meeting.</p>
            <div className="space-y-2">
              {BLOG_CHECKLIST.map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2">
                  <p className="text-sm font-semibold text-white">{item.label}</p>
                  <p className="text-xs text-slate-300">{item.note}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-900/70 p-4 space-y-3">
            <p className="text-sm font-semibold text-cyan-200">Lookbook snippets</p>
            <div className="grid grid-cols-2 gap-3">
              {BLOG_IMAGES.slice(1, 7).map((image) => (
                <figure key={image.src} className="overflow-hidden rounded-xl border border-slate-700 bg-slate-800/70 shadow-slate-950/20">
                  <img
                    src={image.src}
                    alt={image.caption}
                    className="h-28 w-full object-cover"
                    loading="lazy"
                  />
                  <figcaption className="px-2 py-2 text-[11px] text-slate-200 leading-snug">{image.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section
        id="face-card"
        className="bg-slate-900/50 border border-slate-800 rounded-2xl p-8 sm:p-10"
      >
        <div className="space-y-3 mb-6 text-slate-300">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-400/90">Face Card</p>
          <h2 className="text-2xl font-semibold text-white">Turn your AI selfies into shareable emotion cards</h2>
          <p>
            Pick an emotion bucket, drop in your selfie, add a {`{name}`} or {`{your_text}`} line, and export a ready-to-share Face Card.
            Great for quick reactions, gratitude notes, and playful check-ins.
          </p>
          <div className="flex flex-wrap gap-3 text-sm">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/70 px-4 py-2 text-slate-200">
              <span className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-200">Step 1</span>
              Open the studio and generate or upload your selfie.
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/70 px-4 py-2 text-slate-200">
              <span className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-200">Step 2</span>
              Pick an emotion line and paste into the text overlay.
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/70 px-4 py-2 text-slate-200">
              <span className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-200">Step 3</span>
              Export and share to socials or chat.
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleTryNow}
              className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-900 transition hover:bg-cyan-400"
            >
              Open studio to make a Face Card
            </button>
            <button
              type="button"
              onClick={handleFaceCardLink}
              className="inline-flex items-center justify-center rounded-full border border-slate-700 px-5 py-2 text-sm font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-cyan-200"
            >
              View emotion templates
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="relative overflow-hidden rounded-2xl border border-cyan-500/40 bg-gradient-to-br from-slate-900 via-slate-900/60 to-slate-950 shadow-xl shadow-cyan-500/15">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_20%,rgba(59,130,246,0.2),transparent_35%),radial-gradient(circle_at_80%_0,rgba(16,185,129,0.18),transparent_35%)]" />
            <div className="relative space-y-4 p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-cyan-200">Preview</p>
                  <h3 className="text-xl font-semibold text-white">Face Card: {faceCardHero?.label}</h3>
                  <p className="text-sm text-slate-300">{faceCardHero?.useWhen}</p>
                </div>
                <span className="rounded-full bg-cyan-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-cyan-100">
                  Ready to share
                </span>
              </div>
              <div className="rounded-xl border border-slate-700/70 bg-slate-900/80 p-4 space-y-3 shadow-inner shadow-slate-950/30">
                <p className="text-sm font-semibold text-cyan-200">Template ideas</p>
                <ul className="space-y-2 text-sm text-slate-200">
                  {faceCardHero?.templates.slice(0, 3).map((line) => (
                    <li key={line} className="flex gap-2">
                      <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-cyan-400" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-slate-400">
                  Swap in your selfie, overlay text, and send. Works with stickers and brand fonts too.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleTryNow}
                  className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-900 transition hover:bg-cyan-400"
                >
                  Open studio
                </button>
                <button
                  type="button"
                  onClick={handleFaceCardShare}
                  className="inline-flex items-center justify-center rounded-full border border-slate-700 px-5 py-2 text-sm font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-cyan-200"
                >
                  Share sample
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {faceCardGrid.map((emotion) => (
              <div
                key={emotion.id}
                className="rounded-2xl border border-slate-700 bg-slate-900/70 p-4 space-y-2 shadow-lg shadow-slate-950/20"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-200">{emotion.label}</p>
                    <p className="text-sm text-slate-300">{emotion.useWhen}</p>
                  </div>
                  <span className="rounded-full bg-slate-800 px-3 py-1 text-[11px] font-semibold text-slate-200">5 lines</span>
                </div>
                <ul className="space-y-2 text-sm text-slate-200">
                  {emotion.templates.slice(0, 3).map((line) => (
                    <li key={line} className="flex gap-2">
                      <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-emerald-400" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-slate-400">Placeholders: {`{name}`} and {`{your_text}`} for quick personalization.</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-slate-900/50 border border-slate-800 rounded-2xl p-8 sm:p-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-400/90">Packages</p>
          <h2 className="text-2xl font-semibold text-white">See credit packs & features</h2>
          <p className="text-sm text-slate-300">We moved the detailed comparison to keep the homepage lighter.</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate?.('/packages')}
          className="rounded-full bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-900 transition hover:bg-cyan-400"
        >
          View packages
        </button>
      </section>

      <section className="bg-slate-900/40 border border-slate-800 rounded-2xl p-8 sm:p-10">
        <div className="space-y-4 mb-8 text-slate-300">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-400/90">Why people love FaceStyle.fun</p>
          <h2 className="text-2xl font-semibold text-white">Designed around your decisions</h2>
          <p>
            We focus on clarity at every step, from lighting-aware previews to private processing. These highlights sum up what frequent users mention most.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {VALUE_POINTS.map((benefit) => (
            <div key={benefit.title} className="bg-slate-800/70 border border-slate-700 rounded-xl p-6 transition-transform hover:-translate-y-1">
              <h3 className="text-lg font-semibold text-cyan-300 mb-3">{benefit.title}</h3>
              <p className="text-slate-300 text-sm leading-relaxed">{benefit.description}</p>
            </div>
          ))}
        </div>
        <div className="mt-8">
          <button
            type="button"
            onClick={handleTryNow}
            className="rounded-full bg-slate-800/70 border border-cyan-500/60 px-6 py-2 text-sm font-semibold text-cyan-200 transition-all hover:bg-cyan-500/10"
          >
            Try these features with your photo
          </button>
        </div>
      </section>

      <section className="bg-slate-900/40 border border-slate-800 rounded-2xl p-8 sm:p-10">
        <div className="space-y-4 mb-8 text-slate-300">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-400/90">Styling tips & safety</p>
          <h2 className="text-2xl font-semibold text-white">FAQ</h2>
          <p>Common questions on choosing looks, privacy, and using the app on the go.</p>
        </div>
        <div className="space-y-4">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.question}
              className="group rounded-xl border border-slate-700 bg-slate-800/60 px-5 py-4 transition"
            >
              <summary className="flex cursor-pointer items-center justify-between gap-3 text-left text-lg font-semibold text-cyan-300">
                {item.question}
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-cyan-500/60 bg-slate-900/70 text-sm font-bold text-cyan-200 transition-colors group-open:border-cyan-300 group-open:text-white">
                  <span className="-mt-[1px]">{'+'}</span>
                </span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.answer}</p>
            </details>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleTryNow}
            className="rounded-full border border-cyan-500/70 px-6 py-2 text-sm font-semibold text-cyan-200 transition-all hover:bg-cyan-500/10"
          >
            Upload a selfie securely
          </button>
          <button
            type="button"
            onClick={handleTipsClick}
            className="rounded-full border border-slate-600 px-6 py-2 text-sm font-semibold text-slate-200 transition-all hover:border-cyan-300"
          >
            Read more style guides
          </button>
        </div>
      </section>

      <section className="bg-slate-900/40 border border-slate-800 rounded-2xl p-8 sm:p-10">
        <div className="space-y-4 mb-6 text-slate-300">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-400/90">Transparent & compliant</p>
          <h2 className="text-2xl font-semibold text-white">Policies you can trust</h2>
          <p>
            Google Ads reviewers and new users alike look for clear policies. We keep everything readable so you know exactly how FaceStyle.fun operates.
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          {LEGAL_LINKS.map((link) => (
            <a
              key={link.path}
              href={link.path}
              onClick={(event) => handlePolicyClick(event, link.path)}
              className="flex flex-col gap-1 rounded-2xl border border-slate-700 bg-slate-800/70 px-5 py-4 text-sm font-semibold text-slate-200 transition-all hover:border-cyan-400 hover:text-white hover:-translate-y-0.5"
            >
              <span>{link.label}</span>
              {POLICY_SUMMARIES[link.path] && <span className="text-xs font-normal text-slate-400">{POLICY_SUMMARIES[link.path]}</span>}
            </a>
          ))}
        </div>
      </section>

      <section className="bg-slate-900/40 border border-slate-800 rounded-2xl p-8 sm:p-10 flex flex-col gap-8 lg:flex-row lg:items-center">
        <div className="space-y-4 text-slate-300 lg:w-1/2">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-400/90">Social proof</p>
          <h2 className="text-2xl font-semibold text-white">Enjoyed your style transformation? Share your thoughts on Google!</h2>
          <p>
            Review build trust and unlock more payments from new vistors.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href={GOOGLE_REVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={REVIEW_BUTTON_CLASS}
            >
              Leave a Google Review
            </a>
            <a
              href={WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className={WHATSAPP_BUTTON_CLASS}
            >
              <WhatsAppIcon className="h-4 w-4 text-emerald-300" />
              Chat on WhatsApp
            </a>
          </div>
          <div className="text-xs text-slate-400 max-w-sm">
            <p className="text-xs text-slate-400 max-w-xs">
              "Enjoyed your style transformation? Share your thoughts on Google!" - every review builds trust with new customers.
            </p>
          </div>
        </div>
        <div className="lg:w-1/2 flex flex-col items-center gap-4">
          <div className="bg-slate-100/90 rounded-2xl p-4 shadow-2xl shadow-cyan-500/20 border border-white/60">
            <img
              src="/trust/google-review-qr.png"
              alt="Scan to review FaceStyle.fun on Google"
              className="w-40 h-40 sm:w-48 sm:h-48 object-contain"
              loading="lazy"
            />
          </div>
          <p className="text-xs text-slate-400 text-center">
            Scan the QR to jump straight to our Google Business review page from any phone.
          </p>
        </div>
      </section>

      <section className="bg-slate-900/40 border border-slate-800 rounded-2xl p-8 sm:p-10">
        <div className="space-y-4 mb-6 text-slate-300">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-400/90">Talk to a human</p>
          <h2 className="text-2xl font-semibold text-white">Need help?</h2>
          <p>
            Reach our support team anytime with styling questions, credit issues, or partnership opportunities. We answer within 24 hours on business days.
          </p>
        </div>
        <p className="text-sm text-slate-400 mb-6">{CONTACT.location}</p>
        <a href={`mailto:${CONTACT.email}`} className="inline-flex px-4 py-3 rounded-xl bg-slate-800/70 border border-slate-700 hover:border-cyan-400 transition-colors text-slate-200 text-sm font-semibold mb-6">
          {CONTACT.email}
        </a>
        <a
          href={WHATSAPP_LINK}
          target="_blank"
          rel="noopener noreferrer"
          className={`${WHATSAPP_BUTTON_CLASS} mb-6 w-full sm:w-auto justify-center`}
        >
          <WhatsAppIcon className="h-4 w-4 text-emerald-300" />
          WhatsApp us now
        </a>
        <button
          type="button"
          onClick={handleTryNow}
          className="rounded-full bg-cyan-500/90 px-6 py-2 text-sm font-semibold text-slate-900 transition-all hover:bg-cyan-400"
        >
          Upload a photo & get started
        </button>
      </section>
    </div>
  );
};

export default HomepageSections;
