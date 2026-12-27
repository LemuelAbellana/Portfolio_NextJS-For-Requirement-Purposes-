'use client';

import { useId, useLayoutEffect, useRef } from 'react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '@/lib/gsap';

/**
 * Large, decorative LA monogram for the hero (same geometry as ui/Logo.jsx, copied so the
 * letters and the arrow can move separately). Shown from lg up only, so everything below
 * runs only there (gsap.matchMedia).
 * - Intro (after the loader): letters settle in, then the gold arrow shoots up into place.
 * - Gentle loop (paused off screen): the arrow climbs a little and a shine runs up it. The
 *   letters stay put so the monogram's edges keep lining up with the name + summary beside it.
 * - Fine pointers: a subtle 3D tilt toward the cursor, letter/arrow parallax, a glare that
 *   follows the pointer; hover lifts the arrow, click fires it up-right.
 * Reduced motion: the static logo, nothing moves.
 * lg+ with WebGL, ModelFlight draws a 3D model over this box and hides it (data-live="on" on the
 * slot); the loops pause meanwhile. This SVG is then only the layout box and the fallback.
 */
const LETTERS = 'M50.46 35.99L45.82 40.13L51.49 51.48L58.23 51.49ZM38.72 12.51L32.64 12.52L17.81 42.18L24.55 42.17L35.68 19.89L41.49 31.47L46.15 27.35ZM28.03 12.51L21.30 12.52L1.81 51.49L17.20 51.48L20.26 45.36L11.60 45.34Z';
const ARROW = 'M62.19 19.31L49.11 21.95L51.67 24.82L39.61 35.55L33.32 29.26L22.20 51.49L28.64 51.49L34.89 38.99L39.40 43.45L55.50 29.12L58.05 31.99Z';

// Cropped tight to the glyphs (top of the letters → their baseline), so the box edges are the
// visible edges. Aspect ratio 604 / 390 — the parent sizes the box (see HeroSection). Only inner
// elements are animated, so the root's box/opacity stay free for the parent's 3D hand-off slot.
const VB = { x: 1.8, y: 12.5, w: 60.4, h: 39 };

export default function HeroLogo({ className = '' }) {
    const rootRef = useRef(null);
    const uid = useId().replace(/[^\w-]/g, '');
    const ids = { shine: `hl-shine-${uid}`, glare: `hl-glare-${uid}`, clipL: `hl-cl-${uid}`, clipA: `hl-ca-${uid}` };

    useLayoutEffect(() => {
        const root = rootRef.current;
        if (!root || prefersReducedMotion()) return;
        const mm = gsap.matchMedia();
        mm.add(
            { lg: '(min-width: 1024px)', fine: '(hover: hover) and (pointer: fine)' },
            (ctx) => {
                if (!ctx.conditions.lg) return;
                let alive = true;
                let fallback;
                gsap.set('[data-l-in]', { autoAlpha: 0, y: 5, scale: 0.94, transformOrigin: '50% 100%' });
                gsap.set('[data-a-in]', { autoAlpha: 0, x: -16, y: 16 });

                const startLoop = () => {
                    const loops = [
                        gsap.to('[data-a-loop]', { x: 1.2, y: -1.2, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
                        gsap.fromTo('[data-shine]', { x: 0 }, { x: 72, duration: 1.6, ease: 'power2.inOut', repeat: -1, repeatDelay: 3.4 }),
                    ];
                    // Run only on screen, and not while ModelFlight's 3D model stands in for this SVG
                    // (it sets data-live="on" on the hero slot around us).
                    const holder = root.closest('[data-model-slot]');
                    let onScreen = false;
                    const apply = () => {
                        const run = onScreen && holder?.dataset.live !== 'on';
                        loops.forEach((t) => (run ? t.resume() : t.pause()));
                    };
                    const st = ScrollTrigger.create({
                        trigger: root,
                        start: 'top bottom',
                        end: 'bottom top',
                        onToggle: (self) => {
                            onScreen = self.isActive;
                            apply();
                        },
                    });
                    onScreen = st.isActive;
                    apply();
                    if (holder) {
                        const mo = new MutationObserver(apply);
                        mo.observe(holder, { attributes: true, attributeFilter: ['data-live'] });
                        cleanups.push(() => mo.disconnect());
                    }
                };

                let played = false;
                const intro = () => {
                    if (played || !alive) return;
                    played = true;
                    // Starts after the hero name has risen (HeroSection's chars finish ~1.9s in).
                    ctx.add(() => {
                        gsap.timeline({ delay: 1.3 })
                            .to('[data-l-in]', { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out' })
                            .to('[data-a-in]', { autoAlpha: 1, x: 0, y: 0, duration: 0.8, ease: 'back.out(1.7)' }, '-=0.45')
                            .add(() => ctx.add(startLoop));
                    });
                };
                const introSeen = window.__introDone || document.documentElement.hasAttribute('data-intro-seen');
                if (introSeen) intro();
                else {
                    window.addEventListener('intro-done', intro, { once: true });
                    fallback = setTimeout(intro, 4000);
                }

                const cleanups = [
                    () => {
                        alive = false;
                        window.removeEventListener('intro-done', intro);
                        clearTimeout(fallback);
                    },
                ];

                // Pointer tilt / parallax / glare / hover / click: real mice only.
                if (ctx.conditions.fine) {
                    const q = gsap.utils.selector(root);
                    const tilt = q('[data-tilt]')[0];
                    const svg = q('svg')[0];
                    const arrowHover = q('[data-a-hover]')[0];
                    const glares = q('[data-glare]');
                    const area = root.closest('section') || root;
                    const opts = { duration: 0.6, ease: 'power3.out' };
                    gsap.set(tilt, { transformPerspective: 900 });
                    const to = {
                        rx: gsap.quickTo(tilt, 'rotationX', opts),
                        ry: gsap.quickTo(tilt, 'rotationY', opts),
                        lx: gsap.quickTo(q('[data-l-par]'), 'x', opts),
                        ly: gsap.quickTo(q('[data-l-par]'), 'y', opts),
                        ax: gsap.quickTo(q('[data-a-par]'), 'x', opts),
                        ay: gsap.quickTo(q('[data-a-par]'), 'y', opts),
                        gx: gsap.quickTo(glares, 'x', { duration: 0.3, ease: 'power2.out' }),
                        gy: gsap.quickTo(glares, 'y', { duration: 0.3, ease: 'power2.out' }),
                    };
                    let hovering = false;
                    let glareOn = false;

                    const slot = root.closest('[data-model-slot]');
                    const onMove = (e) => {
                        if (slot?.dataset.live === 'on') return; // hidden behind the 3D model
                        const r = svg.getBoundingClientRect();
                        const span = Math.max(r.width, 360);
                        const nx = gsap.utils.clamp(-1, 1, (e.clientX - (r.left + r.width / 2)) / span);
                        const ny = gsap.utils.clamp(-1, 1, (e.clientY - (r.top + r.height / 2)) / span);
                        to.ry(nx * 8);
                        to.rx(-ny * 8);
                        to.lx(nx * 1.2);
                        to.ly(ny * 1.2);
                        to.ax(nx * 2.8);
                        to.ay(ny * 2.8);
                        // Glare position in viewBox units.
                        to.gx(VB.x + ((e.clientX - r.left) / r.width) * VB.w);
                        to.gy(VB.y + ((e.clientY - r.top) / r.height) * VB.h);
                        if (!glareOn) {
                            glareOn = true;
                            gsap.to(glares, { opacity: 1, duration: 0.4, overwrite: 'auto' });
                        }
                    };
                    const onLeaveArea = () => {
                        glareOn = false;
                        ['rx', 'ry', 'lx', 'ly', 'ax', 'ay'].forEach((k) => to[k](0));
                        gsap.to(glares, { opacity: 0, duration: 0.5, overwrite: 'auto' });
                    };
                    const lift = (x, y, duration = 0.5, ease = 'power3.out') => gsap.to(arrowHover, { x, y, duration, ease, overwrite: 'auto' });
                    const onEnter = () => {
                        hovering = true;
                        lift(2.6, -2.6);
                    };
                    const onLeave = () => {
                        hovering = false;
                        lift(0, 0, 0.6);
                    };
                    const onClick = () => {
                        gsap.timeline({ defaults: { overwrite: 'auto' } })
                            .to(arrowHover, { x: 7, y: -7, duration: 0.18, ease: 'power2.out' })
                            .to(arrowHover, { x: hovering ? 2.6 : 0, y: hovering ? -2.6 : 0, duration: 0.9, ease: 'elastic.out(1, 0.45)' });
                    };

                    area.addEventListener('pointermove', onMove);
                    area.addEventListener('pointerleave', onLeaveArea);
                    root.addEventListener('pointerenter', onEnter);
                    root.addEventListener('pointerleave', onLeave);
                    root.addEventListener('click', onClick);
                    cleanups.push(() => {
                        area.removeEventListener('pointermove', onMove);
                        area.removeEventListener('pointerleave', onLeaveArea);
                        root.removeEventListener('pointerenter', onEnter);
                        root.removeEventListener('pointerleave', onLeave);
                        root.removeEventListener('click', onClick);
                    });
                }

                return () => cleanups.forEach((fn) => fn());
            },
            root
        );

        return () => mm.revert();
    }, []);

    return (
        <div ref={rootRef} aria-hidden="true" className={`select-none ${className}`}>
            <div data-tilt className="h-full">
                <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} className="block h-full w-full overflow-visible" focusable="false">
                    <defs>
                        {/* Highlight colour: --on-purple is a near-white in both themes. */}
                        <linearGradient id={ids.shine}>
                            <stop offset="0" stopColor="var(--on-purple)" stopOpacity="0" />
                            <stop offset="0.5" stopColor="var(--on-purple)" stopOpacity="0.6" />
                            <stop offset="1" stopColor="var(--on-purple)" stopOpacity="0" />
                        </linearGradient>
                        <radialGradient id={ids.glare}>
                            <stop offset="0" stopColor="var(--on-purple)" stopOpacity="0.4" />
                            <stop offset="1" stopColor="var(--on-purple)" stopOpacity="0" />
                        </radialGradient>
                        <clipPath id={ids.clipL}>
                            <path d={LETTERS} />
                        </clipPath>
                        <clipPath id={ids.clipA}>
                            <path d={ARROW} />
                        </clipPath>
                    </defs>

                    <g data-l-par>
                        <g data-l-in>
                            <path fill="var(--purple-bright)" d={LETTERS} />
                            <g clipPath={`url(#${ids.clipL})`}>
                                <circle data-glare r="16" fill={`url(#${ids.glare})`} opacity="0" />
                            </g>
                        </g>
                    </g>

                    <g data-a-par>
                        <g data-a-in>
                            <g data-a-hover>
                                <g data-a-loop>
                                    <path fill="var(--gold)" d={ARROW} />
                                    <g clipPath={`url(#${ids.clipA})`}>
                                        <circle data-glare r="16" fill={`url(#${ids.glare})`} opacity="0" />
                                        {/* A band perpendicular to the arrow's climb, swept along it. */}
                                        <g transform="rotate(-39 32 32)">
                                            <rect data-shine x="2" y="-20" width="9" height="104" fill={`url(#${ids.shine})`} />
                                        </g>
                                    </g>
                                </g>
                            </g>
                        </g>
                    </g>
                </svg>
            </div>
        </div>
    );
}
