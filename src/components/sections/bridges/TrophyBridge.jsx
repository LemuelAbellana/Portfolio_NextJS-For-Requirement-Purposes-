'use client';

import { useLayoutEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import MiniStage from '@/components/three/MiniStage';
import buildTrophy from '@/components/three/models/trophy';
import { achievements } from '@/data/achievements';

/**
 * Journey → Achievements bridge: an award ceremony. A sticky stage (CSS sticky, no pin) scrubbed by
 * one ScrollTrigger: the house curtains come up out of the dark and part from the centre as a spotlight
 * fades in; the gold trophy rises into it on a gentle spiral, catches a glint and a few sparks; behind
 * it a ring of the real award names (from src/data) turns with the scroll, and a tally counts
 * 00 → {achievements.length} at the foot of the stage. Then the trophy lifts away toward the camera,
 * the ring zooms past, the curtains close behind it and dissolve into the page background, handing off
 * to "The trophy wall".
 *
 * The same timeline drives the DOM layers and writes its (scrub-smoothed) progress into pRef, which
 * MiniStage hands to the trophy model as state.progress, so 2D and 3D stay in lockstep both ways.
 * Phones and tablets: a shorter stage whose scrub starts while it rises into view and
 * "The trophy wall" is pulled up under its fading end, so no screen is empty.
 * Reduced motion / no JS: the DOM rests in its open-stage pose (curtains gathered, ring and full tally
 * shown) and the trophy renders one frame at 0.5.
 */

const TOTAL = achievements.length;
const pad = (n) => String(n).padStart(2, '0');

// Circular text: a circle path starting at 12 o'clock, clockwise (glyphs stand outward, upright at
// the top). Letter spacing is solved so the names fill the circumference exactly; the font shrinks
// only if the text would not fit at fsMax. JetBrains Mono advance = 0.6em. ViewBox is 1000×1000.
const circle = (r) => `M500,${500 - r} a${r},${r} 0 1 1 0,${2 * r} a${r},${r} 0 1 1 0,${-2 * r}`;
const ring = (cats, r, fsMax) => {
    const text = `${achievements
        .filter((a) => cats.includes(a.category))
        .map((a) => a.title.toUpperCase())
        .join(' · ')} · `;
    const per = (2 * Math.PI * r * 0.995) / text.length;
    const fs = Math.min(fsMax, per / 0.66);
    return { id: `tb-ring-${r}-${cats.join('')}`, d: circle(r), text, fs: +fs.toFixed(2), ls: +(per - 0.6 * fs).toFixed(2) };
};
const OUTER_R = 455;
const INNER_R = 385;
const RING_OUTER = ring(['Awards', 'Events'], OUTER_R, 17); // desktop, gold
const RING_OUTER_SM = ring(['Awards'], OUTER_R, 30); // mobile: the awards alone, larger type
const RING_INNER = ring(['Programs', 'Organizations'], INNER_R, 15); // desktop, fainter, counter-turns

// Light cone from the top centre (conic: 0deg = up, so 162 → 198deg points straight down), faded
// along its length, plus a soft pool where it lands (alpha masks only).
const CONE =
    'conic-gradient(from 162deg at 50% -6%, transparent 0deg, color-mix(in srgb, var(--gold) 22%, transparent) 10deg, color-mix(in srgb, var(--gold) 32%, transparent) 18deg, color-mix(in srgb, var(--gold) 22%, transparent) 26deg, transparent 36deg)';
const CONE_FADE = 'linear-gradient(to bottom, black 0%, black 30%, transparent 90%)';
const POOL = 'radial-gradient(ellipse 30% 12% at 50% 77%, color-mix(in srgb, var(--gold) 18%, transparent), transparent 70%)';

// Curtain panel in the page colour: soft vertical folds, a warm rim where the spotlight catches the
// inner edge, and a fall-off into the dark at the top (so it hangs out of the fly space) and floor.
const curtain = (dir) =>
    [
        'linear-gradient(to bottom, var(--bg) 0%, transparent 34%, transparent 80%, color-mix(in srgb, var(--bg) 70%, transparent) 100%)',
        `linear-gradient(${dir}, transparent 70%, color-mix(in srgb, var(--gold) 9%, transparent) 100%)`,
        `repeating-linear-gradient(${dir}, var(--bg) 0%, color-mix(in srgb, var(--text) 7%, var(--bg)) 7.15%, var(--bg) 14.3%)`,
    ].join(', ');
const REST_DESKTOP = 0.14; // gathered width of each curtain (fraction of its half of the stage)
const REST_MOBILE = 0.12;

function RingText({ r, className = '' }) {
    return (
        <text className={className} fontSize={r.fs} letterSpacing={r.ls}>
            <textPath href={`#${r.id}`}>{r.text}</textPath>
        </text>
    );
}

export default function TrophyBridge() {
    const rootRef = useRef(null);
    const pRef = useRef(0);

    useLayoutEffect(() => {
        const root = rootRef.current;
        if (!root || prefersReducedMotion()) {
            pRef.current = 0.5;
            return;
        }
        const mm = gsap.matchMedia(root);
        mm.add({ desktop: '(min-width: 1024px) and (min-height: 501px)', mobile: 'not all and (min-width: 1024px) and (min-height: 501px)' }, (ctx) => {
            const { desktop } = ctx.conditions;
            const rest = desktop ? REST_DESKTOP : REST_MOBILE;
            const q = gsap.utils.selector(root);
            const curtains = q('[data-tb-curtain]');
            const [light] = q('[data-tb-light]');
            const [rings] = q('[data-tb-rings]');
            const [outer] = q('[data-tb-outer]');
            const [inner] = q('[data-tb-inner]');
            const [hairline] = q('[data-tb-hairline]');
            const [tally] = q('[data-tb-tally]');
            const [num] = q('[data-tb-num]');
            const flight = { p: 0 };
            const count = { n: 0 };
            const late = { immediateRender: false };
            num.textContent = pad(0);

            // House lights: the closed curtains come up out of the dark as the bridge rises into view.
            gsap.fromTo(curtains, { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top 80%', end: desktop ? 'top top' : 'top 40%', scrub: 0.6, invalidateOnRefresh: true } });

            // Timeline units = progress (total duration 1).
            const tl = gsap.timeline({
                scrollTrigger: { trigger: root, start: desktop ? 'top top' : 'top 60%', end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true },
            });
            tl.to(flight, { p: 1, duration: 1, ease: 'none', onUpdate: () => (pRef.current = flight.p) }, 0)
                // Curtains part from the centre…
                .fromTo(curtains, { scaleX: 1 }, { scaleX: rest, duration: 0.3, ease: 'power3.inOut' }, 0.06)
                // …as the spotlight comes up on the stage.
                .fromTo(light, { opacity: 0, scaleX: 0.55 }, { opacity: 1, scaleX: 1, duration: 0.26, ease: 'power2.inOut' }, 0.1)
                // The ring of names: hairline draws round, type settles in, and both rings turn with the scroll.
                // (Phones: the hairline just fades in with the ring; drawing it repaints every frame.)
                .fromTo(hairline, { drawSVG: desktop ? '0% 0%' : '0% 100%' }, { drawSVG: '0% 100%', duration: 0.26, ease: 'power2.inOut' }, 0.18)
                .fromTo(rings, { opacity: 0, scale: 0.84 }, { opacity: 1, scale: 1, duration: 0.22, ease: 'power2.out' }, 0.2)
                .fromTo(outer, { rotation: -30 }, { rotation: 90, duration: 0.8, ease: 'none' }, 0.1)
                .fromTo(inner, { rotation: 20 }, { rotation: -60, duration: 0.8, ease: 'none' }, 0.1)
                // The tally at the foot of the stage.
                .fromTo(tally, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.16, ease: 'power2.out' }, 0.26)
                .to(count, { n: TOTAL, duration: 0.3, ease: 'power1.out', onUpdate: () => (num.textContent = pad(Math.round(count.n))) }, 0.28)
                // Curtain call: the ring zooms past, the tally bows out, the light widens into the page,
                // the curtains close behind the departing trophy and dissolve into the page colour.
                .fromTo(rings, { opacity: 1, scale: 1 }, { opacity: 0, scale: 1.28, duration: 0.16, ease: 'power1.in', ...late }, 0.64)
                .fromTo(tally, { opacity: 1, y: 0 }, { opacity: 0, y: 12, duration: 0.12, ease: 'power1.in', ...late }, 0.66)
                .fromTo(light, { opacity: 1, scaleX: 1 }, { opacity: 0, scaleX: 3.2, duration: 0.3, ease: 'sine.inOut', ...late }, 0.7)
                .fromTo(curtains, { scaleX: rest }, { scaleX: 1, duration: 0.18, ease: 'power2.inOut', ...late }, 0.72)
                .fromTo(curtains, { opacity: 1 }, { opacity: 0, duration: 0.14, ease: 'power1.inOut', ...late }, 0.86);

            return () => {
                num.textContent = pad(TOTAL);
            };
        });
        return () => mm.revert();
    }, []);

    return (
        <section ref={rootRef} aria-hidden="true" className="pointer-events-none relative -mb-[28svh] h-[165svh] select-none [@media(min-width:1024px)_and_(min-height:501px)]:mb-0 [@media(min-width:1024px)_and_(min-height:501px)]:h-[240vh] motion-reduce:mb-0 motion-reduce:h-svh!">
            <div className="sticky top-0 h-svh overflow-hidden">
                {/* will-change on the layers that scale or turn: they are painted once, not on every frame.
                    Curtains (back layer). Rest = gathered at the sides (the reduced-motion / no-JS pose). */}
                <div
                    data-tb-curtain
                    className="pointer-events-none absolute inset-y-0 left-0 w-[calc(50%+1px)] will-change-transform origin-left"
                    style={{ background: curtain('to right'), transform: `scaleX(${REST_DESKTOP})` }}
                />
                <div
                    data-tb-curtain
                    className="pointer-events-none absolute inset-y-0 right-0 w-[calc(50%+1px)] will-change-transform origin-right"
                    style={{ background: curtain('to left'), transform: `scaleX(${REST_DESKTOP})` }}
                />

                {/* Spotlight cone + floor pool. */}
                <div data-tb-light className="pointer-events-none absolute inset-0 origin-top will-change-transform">
                    <div className="absolute inset-0" style={{ background: CONE, WebkitMaskImage: CONE_FADE, maskImage: CONE_FADE }} />
                    <div className="absolute inset-0" style={{ background: POOL }} />
                </div>

                {/* Ring of award names behind the trophy. */}
                <div className="pointer-events-none absolute inset-0 grid place-items-center">
                    <div data-tb-rings className="relative aspect-square w-[min(88vw,62svh)] md:w-[min(72svh,82vw)]">
                        {/* Apart from the text, so drawing it doesn't repaint the type every frame. */}
                        <svg viewBox="0 0 1000 1000" className="absolute inset-0 h-full w-full">
                            <circle
                                data-tb-hairline
                                cx="500"
                                cy="500"
                                r="428"
                                transform="rotate(-90 500 500)"
                                fill="none"
                                strokeWidth="1"
                                vectorEffect="non-scaling-stroke"
                                className="stroke-gold-text/35"
                            />
                        </svg>
                        <div data-tb-outer className="absolute inset-0 will-change-transform">
                            <svg viewBox="0 0 1000 1000" className="h-full w-full fill-gold-text font-mono">
                                <defs>
                                    <path id={RING_OUTER.id} d={RING_OUTER.d} fill="none" />
                                    <path id={RING_OUTER_SM.id} d={RING_OUTER_SM.d} fill="none" />
                                </defs>
                                <RingText r={RING_OUTER} className="hidden md:inline" />
                                <RingText r={RING_OUTER_SM} className="md:hidden" />
                            </svg>
                        </div>
                        <div data-tb-inner className="absolute inset-0 hidden will-change-transform md:block">
                            <svg viewBox="0 0 1000 1000" className="h-full w-full fill-gold-text font-mono opacity-45">
                                <defs>
                                    <path id={RING_INNER.id} d={RING_INNER.d} fill="none" />
                                </defs>
                                <RingText r={RING_INNER} />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Tally at the foot of the stage. */}
                <div data-tb-tally className="pointer-events-none absolute inset-x-0 bottom-[5svh] flex items-end justify-center gap-4">
                    <span data-tb-num className="inline-block w-[2ch] text-right font-display text-[clamp(2.75rem,6vw,4.5rem)] leading-[0.85] text-text">
                        {pad(TOTAL)}
                    </span>
                    <span className="flex items-start gap-2.5 pb-1 font-mono text-xs uppercase leading-relaxed md:text-[11px] tracking-[0.28em] text-gold-text">
                        <span className="mt-1 h-3.5 w-[3px] shrink-0 rounded-full bg-purple-bright" />
                        <span>
                            Awards, scholarships
                            <br />
                            &amp; programs
                        </span>
                    </span>
                </div>

                <MiniStage
                    build={buildTrophy}
                    progressRef={pRef}
                    label="A gold trophy rising into a spotlight"
                    className="pointer-events-none absolute inset-0"
                />
            </div>
        </section>
    );
}
