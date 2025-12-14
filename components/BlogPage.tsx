import React, { useState } from 'react';
import Header from './Header';
import Footer from './Footer';
import { useAppState } from '../hooks/useAppState';
import { galleryItems, GalleryItem } from '../data/gallery';

interface BlogPageProps {
  onNavigate: (path: string) => void;
}

type BlogPost = {
  id: string;
  category: string;
  readTime: string;
  title: string;
  subtitle: string;
  excerpt: string;
  gradientFrom: string;
  gradientTo: string;
  ctaLabel: string;
  imageKey?: string;
  relatedGalleryId?: string;
};

const POSTS: BlogPost[] = [
  {
    id: 'base-accent-color',
    category: 'COLOR PAIRING',
    readTime: '5 MIN READ',
    title: 'Base + Accent color recipes that always land',
    subtitle: 'Zero-clash approach',
    excerpt:
      'Rotate three dependable base tones and one accent hue per week to look intentional without rebuilding your closet.',
    gradientFrom: 'from-amber-500/60',
    gradientTo: 'to-rose-500/40',
    ctaLabel: 'Preview this combo',
    imageKey: 'blog-office-palette',
    relatedGalleryId: 'women_minimal_daily_chic',
  },
  {
    id: 'texture-lift',
    category: 'FABRIC & FIT',
    readTime: '3 MIN READ',
    title: 'Texture lift: elevated without loud prints',
    subtitle: 'Quiet impact',
    excerpt:
      'Swap flat cotton for linen, Oxford weaves, or tweed to get dimension that survives harsh office lighting and video calls.',
    gradientFrom: 'from-sky-500/60',
    gradientTo: 'to-indigo-500/40',
    ctaLabel: 'Plan a texture day',
    imageKey: 'blog-office-texture',
    relatedGalleryId: 'men_tech_startup_founder',
  },
  {
    id: 'team-energy',
    category: 'WORKWEAR',
    readTime: '4 MIN READ',
    title: 'Smart-casual team energy in 10 minutes',
    subtitle: 'Group-proof outfits',
    excerpt:
      'Blend relaxed silhouettes with one sharp detail so you look coordinated on camera and in the room without overthinking.',
    gradientFrom: 'from-cyan-500/60',
    gradientTo: 'to-blue-600/40',
    ctaLabel: 'Assemble the look',
    imageKey: 'blog-office-team',
    relatedGalleryId: 'men_minimal_monochrome_street',
  },
];

const BlogPage: React.FC<BlogPageProps> = ({ onNavigate }) => {
  const { setNotification, setPresetPrompt, setPresetReferenceImage, setPresetGender } = useAppState();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const fetchImageAsDataUrl = async (imageUrl: string): Promise<string> => {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error('Unable to load reference image.');
    }
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to read reference image.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read reference image.'));
      reader.readAsDataURL(blob);
    });
  };

  const resolveRelatedLook = (post: BlogPost): GalleryItem | undefined => {
    const fromId = post.relatedGalleryId
      ? galleryItems.find((item) => item.id === post.relatedGalleryId && item.imageUrl)
      : undefined;
    if (fromId) {
      return fromId;
    }
    const byCategory = galleryItems.find((item) => item.category === post.category && item.imageUrl);
    return byCategory ?? galleryItems.find((item) => Boolean(item.imageUrl));
  };

  const handleCta = async (post: BlogPost) => {
    if (loadingId) {
      return;
    }
    const look = resolveRelatedLook(post);
    if (!look || !look.imageUrl) {
      setNotification({ message: `${post.ctaLabel}. Start a try-on with your selfie.`, type: 'info' });
      onNavigate('/');
      return;
    }

    setLoadingId(post.id);
    try {
      const dataUrl = await fetchImageAsDataUrl(look.imageUrl);
      setPresetReferenceImage(dataUrl);
      setPresetPrompt(look.prompt);
      setPresetGender(look.gender === 'men' ? 'male' : 'female');
      setNotification({
        message: 'Loaded a look to match this blog tip. Upload or select a selfie to run it.',
        type: 'success',
      });
      onNavigate('/');
      window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('facestyle:highlight-upload'));
      }, 150);
    } catch (error) {
      console.error('Blog CTA load failed:', error);
      setNotification({ message: 'Could not load the preview. Try another post.', type: 'error' });
      onNavigate('/');
    } finally {
      setLoadingId(null);
    }
  };

  const blogImages = import.meta.glob('../images/blog/*.{png,jpg,jpeg,webp}', {
    eager: true,
    import: 'default',
  }) as Record<string, string>;

  const resolvePostImage = (imageKey?: string): string | undefined => {
    if (!imageKey) {
      return undefined;
    }
    const match = Object.entries(blogImages).find(([path]) => path.includes(imageKey));
    return match?.[1];
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <Header onNavigate={onNavigate} onTryNow={() => onNavigate('/')} />
      <main className="relative overflow-hidden pb-16">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-cyan-500/12 blur-3xl"></div>
          <div className="absolute right-4 top-24 h-80 w-80 rounded-full bg-fuchsia-500/10 blur-3xl"></div>
          <div className="absolute -right-32 bottom-6 h-96 w-96 rounded-full bg-emerald-400/10 blur-3xl"></div>
        </div>

        <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
          <header className="mb-10 flex flex-col gap-4 md:mb-12 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-sky-400">Style playbook</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
                Dress-code blog for real-world wardrobes
              </h1>
              <p className="mt-3 max-w-2xl text-sm text-slate-300 md:text-base">
                Bite-sized guides on color, texture, and silhouettes so you can show up sharp without feeling overdressed or over-styled.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 text-xs md:text-[13px]">
              <button className="rounded-full border border-slate-700 bg-slate-900/60 px-3 py-1.5 text-slate-200 transition hover:border-sky-400 hover:text-sky-100">
                All topics
              </button>
              <button className="rounded-full border border-slate-800 px-3 py-1.5 text-slate-300 transition hover:border-slate-500 hover:text-slate-100">
                Color pairing
              </button>
              <button className="rounded-full border border-slate-800 px-3 py-1.5 text-slate-300 transition hover:border-slate-500 hover:text-slate-100">
                Fabric and fit
              </button>
              <button className="rounded-full border border-slate-800 px-3 py-1.5 text-slate-300 transition hover:border-slate-500 hover:text-slate-100">
                Workwear
              </button>
            </div>
          </header>

          <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {POSTS.map((post) => (
              <article
                key={post.id}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-800/70 bg-slate-900/60 shadow-[0_18px_45px_rgba(15,23,42,0.75)] backdrop-blur transition hover:-translate-y-1.5 hover:border-sky-500/70 hover:shadow-[0_24px_65px_rgba(8,47,73,0.9)]"
              >
                <div
                  className={`relative h-32 w-full bg-gradient-to-br ${post.gradientFrom} ${post.gradientTo}`}
                  style={
                    resolvePostImage(post.imageKey)
                      ? {
                          backgroundImage: `linear-gradient(135deg, rgba(15,23,42,0.88), rgba(15,23,42,0.68)), url(${resolvePostImage(
                            post.imageKey,
                          )})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }
                      : undefined
                  }
                >
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_0_0,rgba(255,255,255,0.18),transparent_55%),radial-gradient(circle_at_100%_0,rgba(15,23,42,0.7),transparent_55%)]" />

                  <div className="relative flex h-full flex-col justify-between p-4">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em]">
                      <span className="rounded-full bg-slate-950/30 px-3 py-1 text-[10px] text-slate-50/90">
                        {post.category}
                      </span>
                      <span className="rounded-full bg-slate-950/20 px-3 py-1 text-[10px] text-slate-100/80">
                        {post.readTime}
                      </span>
                    </div>

                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-slate-100/75">
                        {post.subtitle}
                      </p>
                      <h2 className="mt-1 line-clamp-2 text-[17px] font-semibold leading-snug md:text-[18px]">
                        {post.title}
                      </h2>
                    </div>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <p className="mb-4 line-clamp-3 text-sm text-slate-300">{post.excerpt}</p>

                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleCta(post)}
                      disabled={loadingId === post.id}
                      className="inline-flex items-center gap-2 rounded-full bg-sky-400/90 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {loadingId === post.id ? 'Loading...' : post.ctaLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCta(post)}
                      disabled={loadingId === post.id}
                      className="group inline-flex items-center gap-1 text-sm font-medium text-sky-300 transition hover:text-sky-200 disabled:cursor-not-allowed"
                    >
                      Read guide{' '}
                      <span className="translate-y-[1px] transition group-hover:translate-x-0.5">&rarr;</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        </div>
      </main>
      <Footer onNavigate={onNavigate} onTryNow={() => onNavigate('/')} />
    </div>
  );
};

export default BlogPage;
