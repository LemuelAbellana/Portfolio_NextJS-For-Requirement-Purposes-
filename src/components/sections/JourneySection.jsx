'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import SectionHeader from '@/components/ui/SectionHeader';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { sound } from '@/lib/sound';
import { journey, journeyIntro } from '@/data/journey';

/*
 * "Year 1 → Year 4": a pinned 3D corridor. Scrolling moves the camera forward (translateZ on the
 * world), so each year's marker and photos float in from the fog and fly past. On top of that,
 * one gsap.ticker loop keeps every card gently drifting and eases a small pointer tilt. The loop
 * only runs while the stage is on screen and the tab is visible. Phones and upright tablets get
 * the same years as normal-flow chapters, so nothing covers the text. Reduced motion: those, static.
 */

const SCENE_QUERY = '(min-width: 1024px) and (min-height: 500px) and (prefers-reduced-motion: no-preference)';

// World units are CSS px. Year k's marker sits GAP * k deep; its photos sit between it and the next marker.
const PERSPECTIVE = 1100;
const GAP = 1500;
const FOCUS = 240; // a marker is "in focus" when it is this far in front of the camera
const LEAD = 1060; // a year becomes current this far before its marker reaches focus: just as the previous marker is gone
const CAM_START = -FOCUS - 800; // year 1's marker starts visible, a little way off
const CAM_END = 3 * GAP + GAP * 0.85 - FOCUS; // ends with year 4's last photo in focus
const markerDepth = (k) => k * GAP;
const yearStart = (k) => markerDepth(k) - FOCUS - LEAD;
// Where each year starts on the progress rail (0–1).
const TICKS = journey.map((_, k) => (k === 0 ? 0 : (yearStart(k) - CAM_START) / (CAM_END - CAM_START)));

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
// Stable pseudo-random numbers so every card keeps its place and rhythm between renders.
const rand = (i, salt) => {
    const s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
    return s - Math.floor(s);
};
const pad = (n) => String(n).padStart(2, '0');

// Cards rendered for the fly-through.
const cards = journey.flatMap((ch, k) => {
    const photos = ch.photos.slice(0, 6);
    return photos.map((ph, j) => ({ ...ph, k, j, n: photos.length, key: `${ch.year}-${j}` }));
});

// Scoped CSS: the preserve-3d chain and the token-based fog read more clearly here than as utilities.
const css = `
.jr-stage { perspective: ${PERSPECTIVE}px; perspective-origin: 50% 46%; }
/* The tilt pivots at the vanishing point; the world inside it is what the camera flies through. */
.jr-tilt, .jr-world { position: absolute; left: 50%; top: 46%; width: 0; height: 0; transform-style: preserve-3d; }
.jr-world { left: 0; top: 0; }
.jr-stage { --cw: 196px; --ch: 250px; }
@media (min-width: 1280px) { .jr-stage { --cw: 232px; --ch: 296px; } }
.jr-card {
    position: absolute; left: 0; top: 0;
    width: var(--cw); height: var(--ch);
    margin-left: calc(var(--cw) / -2); margin-top: calc(var(--ch) / -2);
    transform-style: preserve-3d; opacity: 0;
}
/* The painted layers: without this the browser redraws every photo and marker as the camera scales them. */
.jr-float, .jr-marker > div { will-change: transform; }
.jr-fog { will-change: opacity; }
.jr-card[data-shape='l'] {
    width: calc(var(--ch) * 1.1); height: calc(var(--cw) * 1.02);
    margin-left: calc(var(--ch) * -0.55); margin-top: calc(var(--cw) * -0.51);
}
.jr-float { transition: border-color 0.5s ease, box-shadow 0.5s ease; }
.jr-float[data-focus='true'] {
    border-color: var(--gold-text);
    box-shadow: 0 30px 60px -32px color-mix(in srgb, var(--gold) 50%, transparent);
}
.jr-fog { background: color-mix(in srgb, var(--bg) 84%, var(--purple) 16%); }
[data-theme='light'] .jr-fog { background: color-mix(in srgb, var(--bg) 92%, var(--purple) 8%); }
.jr-marker {
    position: absolute; left: 0; top: 0;
    width: min(90vw, 58rem); margin-left: calc(min(90vw, 58rem) / -2);
    transform-style: preserve-3d; opacity: 0;
}
.jr-num {
    color: transparent; -webkit-text-stroke: 2px var(--gold); paint-order: stroke fill;
    position: relative;
}
[data-theme='light'] .jr-num { -webkit-text-stroke-color: var(--gold-text); }
/* The gold fill and its glow are a second copy that only fades, so the wide shadow is drawn once. */
.jr-num::after {
    content: attr(data-num); position: absolute; inset: 0;
    color: var(--gold); text-shadow: 0 0 70px color-mix(in srgb, var(--gold) 28%, transparent);
    opacity: 0; transition: opacity 0.7s ease; will-change: opacity;
}
.jr-marker[data-focus='true'] .jr-num::after { opacity: 1; }
.jr-glow {
    background:
        radial-gradient(42% 38% at 50% 46%, color-mix(in srgb, var(--purple-bright) 20%, transparent), transparent 70%),
        radial-gradient(70% 60% at 50% 46%, color-mix(in srgb, var(--purple) 14%, transparent), transparent 75%);
}
[data-theme='light'] .jr-glow {
    background: radial-gradient(55% 45% at 50% 46%, color-mix(in srgb, var(--purple) 8%, transparent), transparent 75%);
}
.jr-vignette {
    background:
        linear-gradient(to bottom, var(--bg), transparent 14%, transparent 72%, var(--bg)),
        radial-gradient(ellipse at 50% 46%, transparent 58%, color-mix(in srgb, var(--bg) 75%, transparent) 100%);
}
`;

/**
 * Every year with its caption and photos in normal flow: phones, reduced motion and the server render.
 * On phones the numeral fills with gold and the photos rise as each chapter scrolls in (.fade, .rise
 * in globals.css); with reduced motion nothing moves.
 */
function YearChapters() {
    return (
        <ol className="container-x grid gap-16 md:grid-cols-2 md:gap-12 lg:grid-cols-4 lg:gap-6">
            {journey.map((ch) => (
                <li key={ch.year} className="flex flex-col gap-4">
                    <div className="flex items-end gap-4">
                        <span aria-hidden="true" className="text-outline relative font-display text-8xl leading-none md:text-6xl">
                            {pad(ch.year)}
                            <span className="fade absolute inset-0 text-gold motion-reduce:hidden lg:hidden">
                                {pad(ch.year)}
                            </span>
                        </span>
                        <h3 className="pb-1 font-mono text-xs uppercase tracking-[0.24em] text-gold-text">
                            {ch.label} <span className="max-md:hidden">·</span> <span className="text-purple-text max-md:mt-1 max-md:block">{ch.range}</span>
                        </h3>
                    </div>
                    <p className="font-serif text-2xl leading-tight text-text">{ch.caption}</p>
                    <ul className="grid grid-cols-2 gap-2">
                        {ch.photos.slice(0, 4).map((ph, j) => (
                            // Phones: one wide photo with two under it (the 4th is dropped).
                            <li key={ph.src} className="rise relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-elev max-md:first:col-span-2 max-md:first:aspect-video max-md:nth-4:hidden">
                                <Image src={ph.src} alt={ph.alt} fill sizes={`(max-width: 767px) ${j ? 50 : 100}vw, (max-width: 1023px) 25vw, 13vw`} className="object-cover" />
                            </li>
                        ))}
                    </ul>
                </li>
            ))}
        </ol>
    );
}

export default function JourneySection() {
    const pinRef = useRef(null);
    const worldRef = useRef(null);
    const tiltRef = useRef(null);
    const barRef = useRef(null);
    // Scene layers: enter zoom (scene), outro fly-through (stage), cover (overlay), HUD, hand-off line.
    const sceneRef = useRef(null);
    const stageRef = useRef(null);
    const overlayRef = useRef(null);
    const hudRef = useRef(null);
    const titleRef = useRef(null);
    const nextRef = useRef(null);
    // false = normal-flow chapters (server render, phones, reduced motion); true = fly-through.
    const [scene, setScene] = useState(false);
    const [active, setActive] = useState(0);

    useEffect(() => {
        const mm = gsap.matchMedia();
        mm.add(SCENE_QUERY, () => {
            setScene(true);
            return () => setScene(false);
        });
        return () => mm.revert();
    }, []);

    // Layout effect so cards are placed and faded before the stage is first painted.
    useLayoutEffect(() => {
        if (!scene) return;
        const pin = pinRef.current;
        const world = worldRef.current;
        const tilt = tiltRef.current;

        const items = gsap.utils.toArray('[data-card]', world).map((el, g) => {
            const { k, j, n } = cards[g];
            return {
                el,
                inner: el.firstElementChild,
                fog: el.querySelector('[data-fog]'),
                g,
                k,
                j,
                z: markerDepth(k) + GAP * (0.3 + 0.55 * (n > 1 ? j / (n - 1) : 0.5) + (rand(g, 7) - 0.5) * 0.06),
                phase: rand(g, 4) * Math.PI * 2,
                speed: 0.45 + 0.35 * rand(g, 5),
                amp: 9 + 12 * rand(g, 6),
                o: -1,
                f: -1,
            };
        });
        const markers = gsap.utils.toArray('[data-marker]', world).map((el, k) => {
            el.style.transform = `translate3d(0, 0, ${-markerDepth(k)}px)`;
            return { el, inner: el.firstElementChild, k, o: -1, focus: null };
        });

        // Scatter the cards along the corridor, alternating sides, sized to the viewport.
        const layout = () => {
            const W = Math.min(window.innerWidth, 1600);
            const H = window.innerHeight;
            items.forEach((c) => {
                const side = (c.j + c.k) % 2 ? 1 : -1;
                const x = side * W * (0.2 + 0.17 * rand(c.g, 1));
                const y = (rand(c.g, 2) - 0.5) * H * 0.52;
                const ry = -side * (6 + 10 * rand(c.g, 3));
                c.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${-c.z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg)`;
            });
        };
        layout();

        const state = { p: 0 };
        const view = { rx: 0, ry: 0, tx: 0, ty: 0 };
        let lastYear = -1;
        let focusCard = null;

        const frame = (time = 0, delta = 16.7) => {
            const cam = CAM_START + state.p * (CAM_END - CAM_START);

            // Pointer tilt eases toward its target; a slow sway keeps the camera alive when idle.
            const ease = 1 - Math.pow(0.93, delta / 16.7);
            view.rx += (view.tx - view.rx) * ease;
            view.ry += (view.ty - view.ry) * ease;
            tilt.style.transform = `rotateX(${view.rx.toFixed(3)}deg) rotateY(${view.ry.toFixed(3)}deg)`;
            world.style.transform = `translate3d(${(Math.sin(time * 0.21) * 16).toFixed(2)}px, ${(Math.cos(time * 0.17) * 10).toFixed(2)}px, ${cam.toFixed(1)}px)`;

            // Photos: fade in from the fog, drift, and fade out before they get close to the camera.
            let best = null;
            let bestDist = 420;
            items.forEach((c) => {
                const r = cam - c.z; // < 0: in front of the camera
                const o = clamp01((r + 2800) / 1000) * clamp01((450 - r) / 350);
                const oq = Math.round(o * 100) / 100;
                if (oq !== c.o) {
                    c.el.style.opacity = oq;
                    c.el.style.visibility = oq > 0 ? 'visible' : 'hidden';
                    c.o = oq;
                }
                if (oq <= 0) return;
                const fog = Math.round(clamp01((-r - 300) / 1800) * 85) / 100;
                if (fog !== c.f) {
                    c.fog.style.opacity = fog;
                    c.f = fog;
                }
                const a = time * c.speed + c.phase;
                c.inner.style.transform = `translate3d(${(Math.sin(a * 0.5) * 6).toFixed(2)}px, ${(Math.sin(a) * c.amp).toFixed(2)}px, 0) rotateZ(${(Math.sin(a * 0.8 + 1) * 2).toFixed(2)}deg) rotateY(${(Math.cos(a * 0.6) * 6).toFixed(2)}deg)`;
                const d = Math.abs(r + FOCUS);
                if (d < bestDist) {
                    bestDist = d;
                    best = c;
                }
            });
            if (best !== focusCard) {
                if (focusCard) focusCard.inner.dataset.focus = 'false';
                if (best) best.inner.dataset.focus = 'true';
                focusCard = best;
            }

            // Year markers: come out of the fog, fill with gold in focus, then pass overhead.
            markers.forEach((m) => {
                const r = cam - markerDepth(m.k);
                const o = Math.round(clamp01((r + 2600) / 1400) * clamp01((300 - r) / 500) * 100) / 100;
                if (o !== m.o) {
                    m.el.style.opacity = o;
                    m.el.style.visibility = o > 0 ? 'visible' : 'hidden';
                    m.o = o;
                }
                const focus = r > -FOCUS - 500 && r < 150;
                if (focus !== m.focus) {
                    m.el.dataset.focus = String(focus);
                    m.focus = focus;
                }
                if (o > 0) m.inner.style.transform = `translate3d(0, ${(Math.sin(time * 0.6 + m.k) * 8).toFixed(2)}px, 0) translateY(-50%)`;
            });

            // HUD: progress rail and the current year (the swoosh plays only when the year changes).
            if (barRef.current) barRef.current.style.transform = `scaleX(${state.p.toFixed(4)})`;
            let year = 0;
            for (let k = 1; k < journey.length; k++) if (cam >= yearStart(k)) year = k;
            if (year !== lastYear) {
                if (lastYear !== -1) sound.slide(year > lastYear ? 1 : -1);
                lastYear = year;
                setActive(year);
            }
        };

        // Pin length in viewport heights: the fly-through, then an outro that hands off to Achievements.
        const FLY = 3;
        const OUTRO = 0.85;
        const at = (f) => FLY + OUTRO * f; // timeline position f (0–1) of the way through the outro

        const ctx = gsap.context(() => {
            const tl = gsap.timeline({
                defaults: { ease: 'none' },
                scrollTrigger: {
                    trigger: pin,
                    start: 'top top',
                    end: () => `+=${window.innerHeight * (FLY + OUTRO)}`,
                    pin: true,
                    // Sits BELOW the projects gallery pin (refreshPriority 2),
                    // so refresh after ProjectsSection accounts for its pin spacing.
                    refreshPriority: 1,
                    scrub: 1,
                },
            });
            tl.fromTo(state, { p: 0 }, { p: 1, duration: FLY }, 0)
                // OUTRO: the camera flies through Year 4 — the whole stage zooms past and dissolves into the page.
                .fromTo(stageRef.current, { scale: 1 }, { scale: 1.8, duration: OUTRO * 0.72, ease: 'power2.in' }, at(0))
                .fromTo(stageRef.current, { opacity: 1 }, { opacity: 0, duration: OUTRO * 0.48, ease: 'power1.in' }, at(0.2))
                .fromTo(overlayRef.current, { opacity: 0 }, { opacity: 1, duration: OUTRO * 0.45, ease: 'power1.inOut' }, at(0.2))
                .fromTo(hudRef.current, { opacity: 1, y: 0 }, { opacity: 0, y: -40, duration: OUTRO * 0.42, ease: 'power1.in' }, at(0))
                .fromTo(titleRef.current, { scale: 1, opacity: 1 }, { scale: 0.72, opacity: 0, duration: OUTRO * 0.36, ease: 'power1.in' }, at(0))
                // Hand-off line: arrives on the blank page, then leaves as the pin releases.
                .fromTo(nextRef.current, { opacity: 0, scale: 0.9, y: 0 }, { opacity: 1, scale: 1, duration: OUTRO * 0.14, ease: 'power2.out' }, at(0.72))
                .to(nextRef.current, { opacity: 0, scale: 1.04, y: -16, duration: OUTRO * 0.08, ease: 'power1.in' }, at(0.92));

            // ENTER: as the section scrolls up to the pin, the first frame settles from a slight zoom.
            gsap.fromTo(
                sceneRef.current,
                { scale: 1.12, opacity: 0.4 },
                {
                    scale: 1,
                    opacity: 1,
                    ease: 'none',
                    scrollTrigger: { trigger: pin, start: 'top bottom', end: 'top top', scrub: 1, refreshPriority: 1 },
                }
            );
        }, pin);
        frame(gsap.ticker.time, 16.7);

        // Run the loop only while the stage is on screen and the tab is visible.
        let running = false;
        let onScreen = false;
        const sync = () => {
            const should = onScreen && !document.hidden;
            if (should && !running) gsap.ticker.add(frame);
            if (!should && running) gsap.ticker.remove(frame);
            running = should;
        };
        const io = new IntersectionObserver(
            ([entry]) => {
                onScreen = entry.isIntersecting;
                sync();
            },
            { rootMargin: '120px 0px' }
        );
        io.observe(pin);
        document.addEventListener('visibilitychange', sync);

        // Desktop pointers only: the world leans a few degrees toward the mouse.
        const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        const onMove = (e) => {
            view.ty = (e.clientX / window.innerWidth - 0.5) * 8;
            view.tx = (e.clientY / window.innerHeight - 0.5) * -6;
        };
        const onLeave = () => {
            view.tx = 0;
            view.ty = 0;
        };
        if (fine) {
            window.addEventListener('pointermove', onMove, { passive: true });
            document.documentElement.addEventListener('pointerleave', onLeave);
        }
        window.addEventListener('resize', layout);

        // ScrollTrigger refreshes itself again on window load.
        ScrollTrigger.sort();
        ScrollTrigger.refresh();

        return () => {
            gsap.ticker.remove(frame);
            io.disconnect();
            document.removeEventListener('visibilitychange', sync);
            window.removeEventListener('pointermove', onMove);
            document.documentElement.removeEventListener('pointerleave', onLeave);
            window.removeEventListener('resize', layout);
            ctx.revert();
        };
    }, [scene]);

    const current = journey[active] ?? journey[0];

    return (
        <section id="journey" className="section" style={{ paddingBottom: 0 }} aria-labelledby="journey-title">
            <div className="container-x">
                <SectionHeader id="journey-title" eyebrow={journeyIntro.eyebrow} title={journeyIntro.title} subtitle={journeyIntro.subtitle} />
            </div>

            {!scene ? (
                <YearChapters />
            ) : (
                <>
                    <style>{css}</style>
                    {/* Screen readers get the whole story at once; the 3D stage below is decorative. */}
                    <ol className="sr-only">
                        {journey.map((ch) => (
                            <li key={ch.year}>
                                {ch.label}, {ch.range}: {ch.caption}
                            </li>
                        ))}
                    </ol>

                    {/* z-10 keeps the pinned stage (and its closing bg-bg cover) above the next section. */}
                    {/* The plain wrapper is needed: GSAP moves the pinned div into its own spacer, so React can only
                        remove it (screen made smaller, tablet rotated) through a parent it still knows. */}
                    <div>
                        <div ref={pinRef} className="relative z-10 h-screen overflow-hidden bg-bg">
                            <div ref={sceneRef} className="absolute inset-0 origin-[50%_46%]">
                                <div ref={stageRef} aria-hidden="true" className="jr-stage absolute inset-0 origin-[50%_46%]">
                                    <div className="jr-glow pointer-events-none absolute inset-0" />
                                    <div ref={tiltRef} className="jr-tilt">
                                        <div ref={worldRef} className="jr-world">
                                            {journey.map((ch) => (
                                                <div key={ch.year} data-marker="" className="jr-marker">
                                                    <div className="flex flex-col items-center px-4 text-center">
                                                        <span data-num={pad(ch.year)} className="jr-num font-display text-[clamp(7rem,22vw,17rem)] leading-[0.85]">{pad(ch.year)}</span>
                                                        <span className="mt-4 font-mono text-[0.7rem] uppercase tracking-[0.3em] text-gold-text md:text-xs">
                                                            {ch.label} · <span className="text-purple-text">{ch.range}</span>
                                                        </span>
                                                        <span className="mt-3 max-w-xl font-serif text-[clamp(1.5rem,3.2vw,2.5rem)] leading-[1.1] text-text">{ch.caption}</span>
                                                    </div>
                                                </div>
                                            ))}
                                            {cards.map((c) => (
                                                <div key={c.key} data-card="" data-shape={(c.k + c.j) % 3 === 1 ? 'l' : 'p'} className="jr-card">
                                                    <div className="jr-float relative h-full w-full overflow-hidden rounded-xl border border-line bg-elev shadow-card">
                                                        <Image src={c.src} alt="" fill sizes="22vw" className="object-cover" />
                                                        <div data-fog="" className="jr-fog pointer-events-none absolute inset-0" />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="jr-vignette pointer-events-none absolute inset-0" />
                                </div>
                            </div>

                            {/* HUD: current year + progress rail with a tick per year */}
                            <div ref={hudRef} aria-hidden="true" className="container-x pointer-events-none absolute inset-x-0 bottom-0 pb-7 md:pb-10">
                                <div className="flex items-end justify-between gap-6">
                                    <div>
                                        <p className="font-mono text-xs tracking-[0.2em] text-muted">
                                            <span className="text-gold-text">{pad(active + 1)}</span> / {pad(journey.length)}
                                        </p>
                                        <p ref={titleRef} className="mt-1 origin-bottom-left font-display text-3xl uppercase leading-none text-text md:text-4xl">
                                            {current.label}
                                        </p>
                                    </div>
                                    <p className="font-mono text-xs uppercase tracking-[0.24em] text-purple-text">{current.range}</p>
                                </div>
                                <div className="relative mt-5 h-px rounded-full bg-line">
                                    <span ref={barRef} className="absolute inset-0 origin-left bg-linear-to-r from-gold to-purple-bright" style={{ transform: 'scaleX(0)' }} />
                                    {TICKS.map((t, k) => (
                                        <span
                                            key={k}
                                            className={`absolute top-1/2 flex -translate-y-1/2 flex-col ${k === 0 ? 'items-start' : '-translate-x-1/2 items-center'}`}
                                            style={{ left: `${(t * 100).toFixed(2)}%` }}
                                        >
                                            <span
                                                className={`block h-2 w-2 rounded-full border transition-colors duration-300 ${k <= active ? 'border-gold bg-gold' : 'border-line bg-bg'}`}
                                            />
                                        </span>
                                    ))}
                                </div>
                                <div className="relative mt-3 h-4">
                                    {TICKS.map((t, k) => (
                                        <span
                                            key={k}
                                            className={`absolute top-0 font-mono text-[0.6rem] uppercase tracking-[0.2em] transition-colors duration-300 ${k === 0 ? '' : '-translate-x-1/2'} ${k === active ? 'text-gold-text' : 'text-muted'}`}
                                            style={{ left: `${(t * 100).toFixed(2)}%` }}
                                        >
                                            {journey[k].range}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            {/* OUTRO: the page colour closes over the stage, then a quiet hand-off to Achievements. */}
                            <div ref={overlayRef} aria-hidden="true" className="pointer-events-none absolute inset-0 bg-bg opacity-0" />
                            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
                                <div ref={nextRef} className="flex flex-col items-center text-center opacity-0">
                                    <span className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.35em] text-gold-text md:text-sm">
                                        <span className="h-px w-8 bg-gold md:w-12" />
                                        Up next
                                        <span className="h-px w-8 bg-gold md:w-12" />
                                    </span>
                                    <p className="mt-5 font-display text-[clamp(2.5rem,7vw,6rem)] uppercase leading-[0.92] tracking-tight text-text">
                                        The trophy
                                        <br />
                                        <span className="text-gold-text">wall</span>
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}
