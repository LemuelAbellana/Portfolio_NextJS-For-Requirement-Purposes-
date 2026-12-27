'use client';

import { useLayoutEffect, useRef } from 'react';
import { gsap, SplitText } from '@/lib/gsap';
import MiniStage from '@/components/three/MiniStage';
import buildLaptop from '@/components/three/models/laptop';

/**
 * Services → Projects bridge, "blueprint → production". A sticky stage (no pin): while the 3D laptop
 * flies in from depth and opens onto glowing code, a fine blueprint grid draws itself outward from the
 * centre, crop marks + dimension lines frame the spot where the laptop lands (a design spec), a small
 * build log types its stages, and one sentence rises out of word masks. Then the camera dives into the
 * screen: the grid and the spec frame rush outward past the viewer, the screen becomes the page colour,
 * and "Work that ships" takes over on the same background.
 *
 * One scrubbed ScrollTrigger drives everything (fully reversible): it writes progress 0..1 into pRef
 * (read by MiniStage → models/laptop.js, which owns the eased 3D choreography) and runs the DOM layers
 * on the same timeline. Reduced motion / no JS: a one-screen block showing the finished spec — grid,
 * marks, full log, sentence — with the laptop at its resting pose (progress 0.5).
 *
 * Phones and tablets: a shorter stage whose scrub starts while it rises into view and
 * "Work that ships" is pulled up under its fading end, so no screen is empty.
 *
 * Layout: the sentence never shares space with the laptop — top-left on md+, below the frame on phones;
 * the log sits bottom-right on md+, top-left on phones (the laptop flies in from the upper right).
 */

// Blueprint grid in a 1600×1000 box (slice-scaled, so strokes stay uniform). Majors every 160 units,
// centred; `d` = rings from the centre, used to draw the grid outward. Centre axes are purple.
const LINES = [
    ...Array.from({ length: 11 }, (_, i) => ({ x1: 800 + (i - 5) * 160, y1: 0, x2: 800 + (i - 5) * 160, y2: 1000, d: Math.abs(i - 5) })),
    ...Array.from({ length: 7 }, (_, i) => ({ x1: 0, y1: 500 + (i - 3) * 160, x2: 1600, y2: 500 + (i - 3) * 160, d: Math.abs(i - 3) })),
];

const CORNERS = ['left-0 top-0', 'right-0 top-0 -scale-x-100', 'left-0 bottom-0 -scale-y-100', 'right-0 bottom-0 -scale-100'];

const LOG = [
    { n: '01', text: 'sketch → wireframe' },
    { n: '02', text: 'design system', done: true },
    { n: '03', text: 'components', done: true },
    { n: '04', text: 'api + data', done: true },
    { n: '05', text: 'deploy', done: true },
];

export default function LaptopBridge() {
    const root = useRef(null);
    const pRef = useRef(0);

    useLayoutEffect(() => {
        const el = root.current;
        if (!el) return;
        const mm = gsap.matchMedia();
        mm.add({ motion: '(prefers-reduced-motion: no-preference)', desktop: '(min-width: 1024px) and (min-height: 501px)' }, (ctx) => {
            const { motion, desktop } = ctx.conditions;
            if (!motion) return;
            const q = gsap.utils.selector(el);
            const proxy = { p: 0 };

            const split = SplitText.create(q('[data-say]'), { type: 'words', mask: 'words', tag: 'span' });
            // yPercent here too: the staggered fromTo below only hides the first word until it plays.
            gsap.set(split.words, { display: 'inline-block', yPercent: 115 });
            if (split.masks?.length) gsap.set(split.masks, { display: 'inline-block', overflow: 'hidden' });

            const tl = gsap.timeline({
                defaults: { ease: 'none' },
                scrollTrigger: { trigger: el, start: desktop ? 'top top' : 'top 55%', end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true },
            });
            // The 3D flight (eases live in the model).
            tl.to(proxy, { p: 1, duration: 1, onUpdate: () => (pRef.current = proxy.p) }, 0);

            // 1 · Blueprint: the fine grid washes in, the major lines draw from their middles, ring by ring.
            // Phones: the whole grid fades in as one layer (line drawing and clips repaint every frame).
            if (desktop) {
                tl.fromTo(q('[data-minor]'), { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out' }, 0.04);
                q('[data-line]').forEach((line) => {
                    const d = Number(line.dataset.d) || 0;
                    tl.fromTo(line, { drawSVG: '50% 50%' }, { drawSVG: '0% 100%', duration: 0.2, ease: 'power2.out' }, 0.02 + d * 0.04);
                });
            } else tl.fromTo(q('[data-grid]'), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.02);

            // 2 · Spec frame around the landing spot: corners draw from their vertex, dimensions from their label.
            tl.fromTo(
                q('[data-corner]'),
                desktop ? { drawSVG: '50% 50%' } : { opacity: 0 },
                { ...(desktop ? { drawSVG: '0% 100%' } : { opacity: 1 }), duration: 0.12, stagger: 0.025, ease: 'power2.out' },
                0.26,
            );
            tl.fromTo(q('[data-dim="x"]'), { scaleX: 0 }, { scaleX: 1, duration: 0.12, ease: 'power2.out' }, 0.34);
            tl.fromTo(q('[data-dim="y"]'), { scaleY: 0 }, { scaleY: 1, duration: 0.12, ease: 'power2.out' }, 0.37);
            tl.fromTo(q('[data-dim-label]'), { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.36);

            // 3 · Build log: header + rail, then each stage "types" in (stepped clip), ending on the hand-off line.
            tl.fromTo(q('[data-hud-head]'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.06, ease: 'power1.out' }, 0.04);
            tl.fromTo(q('[data-rail]'), { scaleX: 0 }, { scaleX: 1, duration: 0.56 }, 0.06);
            q('[data-log]').forEach((li, i) => {
                const n = Math.max(4, li.textContent.length);
                tl.fromTo(
                    li,
                    desktop ? { clipPath: 'inset(0% 100% 0% 0%)' } : { opacity: 0, x: -8 },
                    desktop ? { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.07, ease: `steps(${n})` } : { opacity: 1, x: 0, duration: 0.05 },
                    0.1 + i * 0.1,
                );
            });

            // 4 · The sentence rises out of its word masks while the laptop lands, and leaves before the dive.
            tl.fromTo(split.words, { yPercent: 115 }, { yPercent: 0, duration: 0.12, stagger: 0.02, ease: 'power3.out' }, 0.16);
            tl.to(split.words, { yPercent: -115, duration: 0.07, stagger: 0.01, ease: 'power2.in' }, 0.57);

            // 5 · The dive: the blueprint rushes outward past the camera (scale), the log signs off, and the stage bows out on the page colour.
            tl.to(q('[data-grid]'), { scale: desktop ? 2.6 : 2, opacity: 0, duration: 0.3, ease: 'power2.in' }, 0.6);
            tl.fromTo(q('[data-frame]'), { scale: 1, opacity: 1 }, { scale: desktop ? 1.9 : 1.6, opacity: 0, duration: 0.22, ease: 'power2.in' }, 0.6);
            tl.to(q('[data-hud]'), { opacity: 0, y: desktop ? 12 : -12, duration: 0.08, ease: 'power1.in' }, 0.68);
            tl.to(q('[data-stage]'), { opacity: 0, duration: 0.05, ease: 'power1.inOut' }, 0.945);

            return () => {
                split.revert();
                pRef.current = 0;
            };
        });
        return () => mm.revert();
    }, []);

    return (
        <section ref={root} aria-hidden="true" className="pointer-events-none relative -mb-[28svh] h-[165svh] select-none [@media(min-width:1024px)_and_(min-height:501px)]:mb-0 [@media(min-width:1024px)_and_(min-height:501px)]:h-[220vh] motion-reduce:mb-0 motion-reduce:h-svh!">
            <div className="sticky top-0 h-svh overflow-hidden">
                {/* Blueprint grid (fades toward the edges) */}
                <div data-grid className="absolute inset-0 [mask-image:radial-gradient(ellipse_72%_68%_at_50%_52%,black_40%,transparent_100%)]">
                    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" fill="none">
                        <defs>
                            <pattern id="laptop-bridge-minor" width="40" height="40" x="0" y="20" patternUnits="userSpaceOnUse">
                                <path d="M40 0H0V40" className="stroke-purple-bright" strokeWidth="0.75" />
                            </pattern>
                        </defs>
                        <g data-minor>
                            <rect width="1600" height="1000" fill="url(#laptop-bridge-minor)" className="opacity-[0.16]" />
                        </g>
                        {LINES.map((l, i) => (
                            <line
                                key={i}
                                data-line
                                data-d={l.d}
                                x1={l.x1}
                                y1={l.y1}
                                x2={l.x2}
                                y2={l.y2}
                                strokeWidth="1"
                                className={l.d === 0 ? 'stroke-purple-bright opacity-60' : 'stroke-gold-text opacity-[0.22]'}
                            />
                        ))}
                    </svg>
                </div>

                {/* Spec frame: crop marks + dimension lines around where the laptop rests */}
                <div
                    data-frame
                    className="absolute inset-x-[3%] top-[34%] bottom-[28%] md:inset-x-[max(4%,calc(50%_-_46svh))] md:top-[17%] md:bottom-[10%]"
                >
                    {CORNERS.map((c) => (
                        <svg key={c} className={`absolute size-6 md:size-7 ${c}`} viewBox="0 0 28 28" fill="none">
                            <path data-corner d="M1 14V1H14" className="stroke-gold-text" strokeWidth="1.5" />
                        </svg>
                    ))}
                    <div className="absolute inset-x-10 -top-5 flex items-center md:-top-6">
                        <span data-dim="x" className="relative h-px flex-1 origin-right bg-gold-text/40">
                            <span className="absolute -top-1 left-0 h-[9px] w-px bg-gold-text/70" />
                        </span>
                        <span data-dim-label className="px-3 font-mono text-xs md:text-[10px] uppercase leading-none tracking-[0.24em] text-muted">
                            w · fluid
                        </span>
                        <span data-dim="x" className="relative h-px flex-1 origin-left bg-gold-text/40">
                            <span className="absolute -top-1 right-0 h-[9px] w-px bg-gold-text/70" />
                        </span>
                    </div>
                    <div className="absolute inset-y-10 -right-6 hidden flex-col items-center md:flex">
                        <span data-dim="y" className="relative w-px flex-1 origin-bottom bg-gold-text/40">
                            <span className="absolute -left-1 top-0 h-px w-[9px] bg-gold-text/70" />
                        </span>
                        <span data-dim-label className="py-3 font-mono text-[10px] uppercase leading-none tracking-[0.24em] text-muted [writing-mode:vertical-rl]">
                            h · auto
                        </span>
                        <span data-dim="y" className="relative w-px flex-1 origin-top bg-gold-text/40">
                            <span className="absolute -left-1 bottom-0 h-px w-[9px] bg-gold-text/70" />
                        </span>
                    </div>
                </div>

                {/* The 3D laptop */}
                <div data-stage className="absolute inset-0">
                    <MiniStage build={buildLaptop} progressRef={pRef} label="3D laptop opening onto code" className="absolute inset-0" />
                </div>

                {/* Build log HUD */}
                <div data-hud className="absolute inset-x-0 top-[4svh] md:bottom-[5svh] md:top-auto">
                    <div className="container-x flex md:justify-end">
                        <div className="w-[15rem] font-mono text-xs uppercase leading-none tracking-[0.2em] text-muted md:w-[14rem] md:text-[11px]">
                            <div data-hud-head>
                                <p className="flex items-center gap-2.5 text-text">
                                    <span className="h-3 w-[3px] rounded-full bg-purple-bright" />
                                    build.log
                                </p>
                                <div className="mt-2.5 h-px bg-line">
                                    <div data-rail className="h-full origin-left bg-gold" />
                                </div>
                            </div>
                            <ol className="mt-3 space-y-2">
                                {LOG.map((l) => (
                                    <li key={l.n} data-log className="flex w-fit gap-3">
                                        <span className="text-purple-text">{l.n}</span>
                                        <span>
                                            {l.text}
                                            {l.done && <span className="text-gold-text"> ✓</span>}
                                        </span>
                                    </li>
                                ))}
                                <li data-log className="hidden w-fit pt-1 text-gold-text md:block">→ next: selected work</li>
                            </ol>
                        </div>
                    </div>
                </div>

                {/* The sentence */}
                <div className="absolute inset-x-0 bottom-[9svh] md:bottom-auto md:top-[5.5svh]">
                    <p className="container-x font-display text-[clamp(1.75rem,8.2vw,2.75rem)] uppercase leading-[1.04] tracking-tight md:text-[clamp(2rem,min(3.6vw,5.6svh),3.5rem)]">
                        <span data-say className="text-text">
                            From the first sketch
                        </span>{' '}
                        <span data-say className="text-gold-text">
                            to production.
                        </span>
                    </p>
                </div>
            </div>
        </section>
    );
}
