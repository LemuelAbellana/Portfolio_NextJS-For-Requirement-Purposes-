'use client';

import { useLayoutEffect, useRef } from 'react';
import Image from 'next/image';
import { ImageOff, Maximize2 } from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';
import SeeMoreLink from '@/components/ui/SeeMoreLink';
import Lightbox, { useLightbox } from '@/components/ui/Lightbox';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { achievements } from '@/data/achievements';

const featured = achievements.slice(0, 7);
const total = achievements.length;
const pad = (n) => String(n).padStart(2, '0');

// The wall reads column by column in data order (DOM order = 0..6 at every breakpoint).
// lg: three drifting columns of balanced height. md: the column wrappers become `contents`,
// so the tiles flow into a 2-col grid (first tile spans both). Phones: one row to swipe through.
const COLUMNS = [
    [
        { i: 0, h: 'lg:h-[30rem]' },
        { i: 1, h: 'lg:h-[22rem]' },
    ],
    [
        { i: 2, h: 'lg:h-[16.5rem]' },
        { i: 3, h: 'lg:h-[16.5rem]' },
        { i: 4, h: 'lg:h-[16.5rem]' },
    ],
    [
        { i: 5, h: 'lg:h-[22rem]' },
        { i: 6, h: 'lg:h-[30rem]' },
    ],
]
    .map((col) => col.filter(({ i }) => featured[i]))
    .filter((col) => col.length);

// lg column drift in px (symmetric, so every column is at 0 when the wall is centred).
const DRIFT = [40, 130, 75];

// Award names for the scroll-driven marquee: two rows, interleaved, straight from the data.
const MARQUEE_ROWS = [achievements.filter((_, i) => i % 2 === 0), achievements.filter((_, i) => i % 2 === 1)];

// Clip-path states for the tile wipe (all px so GSAP interpolates like for like). The open
// state sits 12px outside the card so the focus outline (3px offset) and hover lift never clip.
const clipShut = (el) => `inset(${el.offsetHeight}px -12px -12px -12px round 20px)`;
const CLIP_OPEN = 'inset(-12px -12px -12px -12px round 20px)';

/**
 * Image card used on the home wall and the gallery page. Opens the lightbox on click.
 * The scrim is built from the page tokens, so it reads as a dark fade in dark mode
 * and a warm paper fade in light mode, with theme text on top (nearly solid behind the text below lg,
 * where there is no hover and the certificates' own print would show through). On hover/focus a thin
 * gold glint sweeps across once (CSS only, skipped under reduced motion).
 * `captionBelow` (gallery): below lg the text sits under the picture instead, for two narrow columns.
 */
export function TrophyCard({ item, onOpen, large = false, captionBelow = false, number, className = '' }) {
    return (
        <button
            type="button"
            onClick={onOpen}
            aria-label={`View ${item.title}`}
            aria-haspopup="dialog"
            className={`group relative ${captionBelow ? 'flex flex-col justify-start lg:block lg:min-h-60' : 'block min-h-60'} w-full overflow-hidden rounded-[1.25rem] border border-line bg-elev text-left transition duration-300 hover:-translate-y-0.5 hover:border-purple-bright focus-visible:border-purple-bright ${className}`}
        >
            {item.image ? (
                // Wrapper takes scroll-driven scale (home wall); the img keeps its own hover zoom.
                <span data-trophy-media aria-hidden="true" className={`absolute inset-0 block ${captionBelow ? 'max-lg:bottom-auto max-lg:aspect-[1.42]' : 'max-md:bottom-auto max-md:aspect-[4/3]'}`}>
                    <Image
                        src={item.image}
                        alt=""
                        fill
                        sizes={captionBelow ? '(max-width: 767px) 50vw, 33vw' : large ? '(max-width: 767px) 85vw, (max-width: 1023px) 95vw, 33vw' : '(max-width: 767px) 85vw, (max-width: 1023px) 50vw, 33vw'}
                        className="object-cover transition duration-700 ease-out group-hover:scale-105 group-focus-visible:scale-105"
                    />
                </span>
            ) : (
                <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-muted/50">
                    <ImageOff className="h-10 w-10" />
                </span>
            )}
            <span aria-hidden="true" className={`absolute inset-0 bg-gradient-to-t from-bg from-10% via-bg/75 via-45% to-bg/0 ${captionBelow ? 'max-lg:hidden' : 'max-lg:from-35% max-lg:via-bg/90 max-lg:via-50% max-lg:to-80%'}`} />
            {/* Gold glint: parked off the left edge, sweeps across on hover, snaps back unseen on leave. */}
            <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-gold/30 to-transparent transition-none group-hover:translate-x-[320%] group-hover:transition-transform group-hover:duration-1000 group-hover:ease-out group-focus-visible:translate-x-[320%] group-focus-visible:transition-transform group-focus-visible:duration-1000 group-focus-visible:ease-out motion-reduce:hidden"
            />
            {number && (
                <span aria-hidden="true" className="absolute left-4 top-4 max-lg:left-2 max-lg:top-2 rounded-full border border-line bg-bg/90 px-2.5 py-1 font-mono text-xs tracking-[0.2em] text-text lg:text-[0.65rem]">
                    {number}
                </span>
            )}
            <span
                aria-hidden="true"
                className={`absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-line bg-bg/90 text-purple-text opacity-0 transition duration-300 pointer-coarse:opacity-100 group-hover:border-purple-bright/50 group-hover:opacity-100 group-focus-visible:opacity-100 ${captionBelow ? 'max-lg:hidden' : ''}`}
            >
                <Maximize2 className="h-4 w-4" />
            </span>
            <span className={captionBelow ? 'block p-3 pt-[calc(70.4%+0.75rem)] lg:absolute lg:inset-x-0 lg:bottom-0 lg:p-6' : 'absolute inset-x-0 bottom-0 block p-5 md:p-6'}>
                {item.category && (
                    <span className="block font-mono text-xs uppercase tracking-[0.2em] text-purple-text lg:text-[0.7rem] [text-shadow:0_1px_8px_var(--bg)]">{item.category}</span>
                )}
                <span className={`mt-2 block font-display uppercase leading-[0.95] tracking-tight text-text ${captionBelow ? 'text-lg max-lg:leading-none lg:text-2xl' : large ? 'text-3xl md:text-5xl' : 'text-2xl'}`}>{item.title}</span>
                {item.description && (
                    <span
                        className={`block text-sm leading-relaxed text-muted transition-all duration-500 ${
                            large ? 'mt-3 max-w-lg max-md:line-clamp-4' : 'max-h-0 overflow-hidden opacity-0 group-hover:mt-3 group-hover:max-h-32 group-hover:opacity-100 group-focus-visible:mt-3 group-focus-visible:max-h-32 group-focus-visible:opacity-100'
                        }`}
                    >
                        {item.description}
                    </span>
                )}
            </span>
        </button>
    );
}

/** Big honest count of everything on record (SectionHeader renders `action` twice: md+ and mobile). */
function RecognitionCount() {
    return (
        <div className="flex items-end gap-4 md:flex-col md:items-end md:gap-2">
            <span aria-hidden="true" data-count className="font-display text-[clamp(4.5rem,10vw,8.5rem)] leading-[0.8] tracking-tight text-gold-text">
                {pad(total)}
            </span>
            <span aria-hidden="true" className="pb-1 font-mono text-xs uppercase leading-relaxed tracking-[0.24em] text-muted lg:text-[0.7rem] md:pb-0 md:text-right">
                Recognitions
                <br />
                on record
            </span>
            <span className="sr-only">{total} recognitions on record</span>
        </div>
    );
}

export default function AchievementsSection() {
    const sectionRef = useRef(null);
    const wallRef = useRef(null);
    const marqueeRef = useRef(null);
    const { index, open, close, setIndex } = useLightbox();

    // The TrophyBridge before this section already did the big entrance, so this section starts
    // on the clean page bg: the heading arrives via SectionHeader's word-mask reveal, the count
    // scrubs up, each tile (lg) is wiped open by a clip-path (image settling from a slight zoom), the
    // lg columns drift at different speeds, cards tilt toward the pointer with a gold glint, and
    // a two-row award-name marquee moves with the scroll (skewing with scroll velocity).
    // Everything is scrubbed/reversible; reduced motion keeps the static final layout.
    useLayoutEffect(() => {
        const section = sectionRef.current;
        const wall = wallRef.current;
        const marquee = marqueeRef.current;
        if (!section || !wall || !marquee) return;

        const mm = gsap.matchMedia();
        mm.add(
            {
                small: '(max-width: 1023.98px)',
                lg: '(min-width: 1024px)',
                fine: '(hover: hover) and (pointer: fine)',
                reduce: '(prefers-reduced-motion: reduce)',
            },
            (ctx) => {
                const { lg, fine, reduce } = ctx.conditions;
                if (reduce) return undefined;
                const cleanups = [];
                const tiles = gsap.utils.toArray('[data-tile]', wall);
                const cols = gsap.utils.toArray('[data-col]', wall);
                const rows = gsap.utils.toArray('[data-marquee-row]', marquee);

                // 1. lg: count of recognitions scrubs 00 → total as the section arrives.
                if (lg) {
                    const counts = gsap.utils.toArray('[data-count]', section);
                    const tally = { v: 0 };
                    gsap.fromTo(
                        tally,
                        { v: 0 },
                        {
                            v: total,
                            ease: 'power1.out',
                            onUpdate: () => counts.forEach((n) => (n.textContent = pad(Math.round(tally.v)))),
                            scrollTrigger: { trigger: section, start: 'top 85%', end: 'top 30%', scrub: 0.6 },
                        }
                    );
                    counts.forEach((n) => (n.textContent = pad(0)));
                    cleanups.push(() => counts.forEach((n) => (n.textContent = pad(total))));
                }

                // 2. lg: columns drift at different speeds (0 offset when the wall is centred).
                if (lg) {
                    cols.forEach((col, c) => {
                        const d = DRIFT[c] ?? 60;
                        gsap.fromTo(
                            col,
                            { y: d },
                            { y: -d, ease: 'none', scrollTrigger: { trigger: wall, start: 'top bottom', end: 'bottom top', scrub: 0.8 } }
                        );
                    });
                }

                // 3. lg: each tile is wiped open from the bottom while its photo settles from a zoom (below lg: .rise).
                if (lg) tiles.forEach((tile) => {
                    const reveal = tile.querySelector('[data-reveal]');
                    const media = tile.querySelector('[data-trophy-media]');
                    if (!reveal) return;
                    const tl = gsap.timeline({
                        scrollTrigger: { trigger: tile, start: 'top 95%', end: 'top 55%', scrub: 0.8, invalidateOnRefresh: true },
                    });
                    tl.fromTo(reveal, { clipPath: () => clipShut(reveal) }, { clipPath: CLIP_OPEN, ease: 'power2.inOut', duration: 1 }, 0);
                    if (media) tl.fromTo(media, { scale: 1.3 }, { scale: 1, ease: 'power2.out', duration: 1 }, 0);
                });

                // 4. Hover tilt toward the pointer (fine pointers, lg only).
                if (lg && fine) {
                    tiles.forEach((tile) => {
                        const el = tile.querySelector('[data-tilt]');
                        if (!el) return;
                        const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3.out' });
                        const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3.out' });
                        const move = (e) => {
                            const r = tile.getBoundingClientRect();
                            ry(((e.clientX - r.left) / r.width - 0.5) * 10);
                            rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
                        };
                        const leave = () => {
                            rx(0);
                            ry(0);
                        };
                        tile.addEventListener('pointermove', move);
                        tile.addEventListener('pointerleave', leave);
                        cleanups.push(() => {
                            tile.removeEventListener('pointermove', move);
                            tile.removeEventListener('pointerleave', leave);
                        });
                    });
                }

                // 5. Marquee: rows slide in opposite directions with the scroll; scroll velocity
                //    adds a brief skew (lg) that eases back to 0 as soon as scrolling stops.
                const dist = lg ? 0.45 : 0.7;
                const mq = { trigger: marquee, start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true };
                if (rows[0]) gsap.fromTo(rows[0], { x: 0 }, { x: () => -window.innerWidth * dist, ease: 'none', scrollTrigger: { ...mq } });
                if (rows[1]) gsap.fromTo(rows[1], { x: () => -window.innerWidth * dist }, { x: 0, ease: 'none', scrollTrigger: { ...mq } });
                const skew = { s: 0 };
                const setSkew = gsap.quickSetter(rows, 'skewX', 'deg');
                const clampSkew = gsap.utils.clamp(-6, 6);
                if (lg) ScrollTrigger.create({
                    trigger: marquee,
                    start: 'top bottom',
                    end: 'bottom top',
                    onUpdate: (self) => {
                        const s = clampSkew(self.getVelocity() / -400);
                        if (Math.abs(s) > Math.abs(skew.s)) {
                            skew.s = s;
                            gsap.to(skew, { s: 0, duration: 0.8, ease: 'power3', overwrite: true, onUpdate: () => setSkew(skew.s) });
                        }
                    },
                });

                cleanups.push(() => gsap.killTweensOf(skew));

                return () => cleanups.forEach((fn) => fn());
            }
        );
        return () => mm.revert();
    }, []);

    return (
        <section ref={sectionRef} id="achievements" aria-labelledby="achievements-title" className="section">
            <div className="container-x">
                <SectionHeader
                    id="achievements-title"
                    number="04"
                    eyebrow="Recognition"
                    title="The trophy wall"
                    subtitle="Scholarships, championships and programs that sharpened how I build — and who I build with."
                    action={<RecognitionCount />}
                />

                <div ref={wallRef} role="list" aria-label="Featured recognition" className="rise max-md:-mx-5 max-md:flex max-md:snap-x max-md:snap-mandatory max-md:scroll-px-5 max-md:overflow-x-auto max-md:px-5 max-md:py-2 max-md:[scrollbar-width:none] gap-4 md:grid md:grid-cols-2 lg:flex lg:items-start lg:gap-5">
                    {COLUMNS.map((col, c) => (
                        <div key={c} data-col className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:gap-5">
                            {col.map(({ i, h }) => (
                                <div
                                    key={featured[i].title}
                                    role="listitem"
                                    data-tile
                                    className={`[perspective:1000px] max-md:h-[27rem] max-md:w-[84%] max-md:shrink-0 max-md:snap-start ${i === 0 ? 'md:col-span-2 md:h-[24rem]' : 'md:h-[20rem]'} ${h}`}
                                >
                                    <div data-tilt className="h-full">
                                        <div data-reveal className="h-full">
                                            <TrophyCard
                                                item={featured[i]}
                                                onOpen={() => open(i)}
                                                large={i === 0}
                                                className="h-full"
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>

            <div className="container-x">
                <SeeMoreLink
                    href="/achievements-gallery"
                    eyebrow={`${total} awards, scholarships & programs`}
                    label="See all recognition"
                    className="mt-8 md:mt-16"
                />
            </div>

            {/* Award names, driven by scroll only (no idle loop). Decorative: the names live in the wall and gallery. */}
            <div ref={marqueeRef} aria-hidden="true" className="mt-12 select-none overflow-hidden py-2 md:mt-20">
                {MARQUEE_ROWS.map((row, r) => (
                    <div
                        key={r}
                        data-marquee-row
                        className={`flex w-max will-change-transform items-center gap-6 whitespace-nowrap font-display text-[clamp(1.75rem,4.5vw,3.75rem)] uppercase leading-[1.15] tracking-tight md:gap-10 ${
                            r === 0 ? 'text-text' : 'text-outline'
                        }`}
                    >
                        {row.map((a) => (
                            <span key={a.title} className="flex items-center gap-6 md:gap-10">
                                {a.title}
                                <span className={`h-2.5 w-2.5 shrink-0 rotate-45 md:h-3 md:w-3 ${r === 0 ? 'bg-purple-bright' : 'bg-gold'}`} />
                            </span>
                        ))}
                    </div>
                ))}
            </div>

            <Lightbox items={featured} index={index} onClose={close} onIndexChange={setIndex} />
        </section>
    );
}
