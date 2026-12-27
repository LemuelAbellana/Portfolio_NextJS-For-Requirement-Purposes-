'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { LOGO_INK_D, LOGO_ACCENT_D } from '@/components/ui/Logo';
import { profile } from '@/data/profile';

const SEEN_KEY = 'lga-intro-seen'; // also read by the boot script in app/layout.jsx
const ARRIVING_KEY = 'pt-arriving'; // + window.__ptArriving: set by PageTransition when it navigates here
const CAP_MS = 2500; // never block longer than this
const MIN_MS = 1900; // shortest the counter takes to reach 100 on a fast connection
const BARS = 6;

// Layout effect so a route-transition arrival hides the SSR'd overlay before it paints.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// The hero starts its own intro on this event (fired as the reveal begins).
const startHero = () => {
    window.__introDone = true;
    window.dispatchEvent(new Event('intro-done'));
};
// Hides the SSR'd overlay via CSS on later client-side visits to "/" (no one-frame flash).
// Set only once the loader is gone: `html[data-intro-seen] .site-loader` is display:none.
const markSeenAttr = () => document.documentElement.setAttribute('data-intro-seen', '');

const announceDone = () => {
    startHero();
    markSeenAttr();
};

const markSeen = () => {
    try {
        sessionStorage.setItem(SEEN_KEY, '1');
    } catch {}
};

// "Lemuel G. Abellana" -> ["Lemuel G.", "Abellana"]
const NAME_LINES = (() => {
    const i = profile.name.lastIndexOf(' ');
    return i > 0 ? [profile.name.slice(0, i), profile.name.slice(i + 1)] : [profile.name];
})();

// Once-per-session intro. The LA mark draws itself in, the name rises letter by letter through masks
// and a big counter runs to 100 over a thin gold rule on the bottom edge.
// Progress = fonts ready + window load, smoothed by time.
// Exit: name and counter slide up out of their masks, the rule hands over to six vertical bars that lift
// away left → right, revealing the hero (which starts its intro as the bars begin to move).
// `.site-loader` (globals.css) supplies fixed positioning, the returning-visitor hide and a no-JS failsafe;
// its colours/layout are overridden inline so the screen follows the theme tokens (the bars are the backdrop).
export default function Loader() {
    const [done, setDone] = useState(false);
    const rootRef = useRef(null);
    const pctRef = useRef(null);
    const lineRef = useRef(null);

    useIsoLayoutEffect(() => {
        // Arriving through a route transition: the transition is the intro, so skip this one entirely.
        let arriving = !!window.__ptArriving;
        try {
            arriving = arriving || sessionStorage.getItem(ARRIVING_KEY) === '1';
            sessionStorage.removeItem(ARRIVING_KEY);
        } catch {}
        if (arriving) {
            window.__ptArriving = false;
            if (rootRef.current) rootRef.current.style.display = 'none';
            markSeen();
            setDone(true);
            requestAnimationFrame(announceDone);
            return;
        }

        try {
            if (sessionStorage.getItem(SEEN_KEY)) {
                setDone(true);
                announceDone();
                return;
            }
        } catch {}

        const root = rootRef.current;
        const q = gsap.utils.selector(root);
        const reduce = prefersReducedMotion();
        const html = document.documentElement;
        html.style.overflow = 'hidden';

        const chars = q('[data-char]');
        const logo = q('[data-logo]');
        const paths = q('[data-logo] path');
        const fades = q('[data-fade]');

        // Entrance
        let introTl = null;
        if (reduce) {
            gsap.set(chars, { yPercent: 0, y: 0 });
            gsap.set(logo, { autoAlpha: 1 });
            gsap.set(paths, { fillOpacity: 1 });
            gsap.set(fades, { autoAlpha: 1, y: 0 });
        } else {
            introTl = gsap
                .timeline({ defaults: { ease: 'expo.out' } })
                .set(logo, { autoAlpha: 1 })
                .fromTo(paths, { drawSVG: '0%', fillOpacity: 0 }, { drawSVG: '100%', duration: 0.85, ease: 'power2.inOut', stagger: 0.12 }, 0)
                .to(paths, { fillOpacity: 1, duration: 0.45, ease: 'power1.out' }, 0.6)
                .fromTo(chars, { yPercent: 120, y: 0 }, { yPercent: 0, duration: 0.9, stagger: 0.025 }, 0.1)
                .fromTo(fades, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06 }, 0.35);
        }

        const signals = { fonts: !document.fonts, load: document.readyState === 'complete' };
        document.fonts?.ready.then(() => (signals.fonts = true));
        const onLoad = () => (signals.load = true);
        window.addEventListener('load', onLoad);

        const start = performance.now();
        let shown = 0;
        let raf = 0;
        let exitTl = null;
        let ended = false;
        let heroStarted = false;

        const go = () => {
            if (heroStarted) return;
            heroStarted = true;
            startHero();
        };

        const end = () => {
            if (ended) return;
            ended = true;
            markSeen();
            html.style.overflow = '';
            setDone(true);
            go();
            markSeenAttr();
        };

        const finish = () => {
            markSeen();
            if (reduce) {
                go();
                exitTl = gsap.to(root, { autoAlpha: 0, duration: 0.25, onComplete: end });
                return;
            }
            // Let the entrance settle (its expo tail barely moves) before leaving.
            const wait = introTl ? Math.max(0, introTl.duration() - introTl.time() - 0.7) : 0;
            exitTl = gsap
                .timeline({ delay: 0.2 + wait, onComplete: end })
                .call(() => introTl?.progress(1), null, 0)
                .to(chars, { yPercent: -120, duration: 0.5, ease: 'power3.in', stagger: 0.01 }, 0)
                .to(q('[data-counter]'), { yPercent: -120, duration: 0.5, ease: 'power3.in' }, 0.05)
                .to([...logo, ...fades], { autoAlpha: 0, y: -14, duration: 0.35, ease: 'power2.in' }, 0)
                .to(q('[data-wash]'), { autoAlpha: 0, duration: 0.4, ease: 'power1.out' }, 0.2)
                // The full rule becomes the bars' bottom edges, then the bars lift away and the hero plays.
                .set(q('[data-rule]'), { autoAlpha: 0 }, 0.25)
                .set(q('[data-edge]'), { autoAlpha: 1 }, 0.25)
                .call(go, null, 0.25)
                .to(q('[data-bar]'), { yPercent: -101, duration: 0.75, ease: 'power4.inOut', stagger: 0.04 }, 0.25);
        };

        const render = () => {
            const n = shown >= 1 ? 100 : Math.max(0, Math.min(99, Math.floor(shown * 100)));
            if (pctRef.current) pctRef.current.textContent = n === 100 ? '100' : String(n).padStart(2, '0');
            if (lineRef.current) lineRef.current.style.transform = `scaleX(${shown})`;
        };

        const tick = (now) => {
            const t = now - start;
            const allIn = Object.values(signals).every(Boolean);
            const ready = allIn || t >= CAP_MS;
            // Time sets the pace; until the page is ready the counter holds short of the end.
            const cap = ready ? 1 : 0.9 * Math.max(Object.values(signals).filter(Boolean).length / 2, t / CAP_MS);
            // Never run ahead of the entrance: GSAP's clock lags while the main thread is busy
            // (hydration, three.js), so the count reaches 100 only once the name has mostly risen.
            const intro = introTl ? Math.min(1, introTl.time() / (introTl.duration() * 0.8 || 1)) : 1;
            const target = Math.max(0, reduce ? cap : Math.min(t / MIN_MS, cap, intro));
            shown += (target - shown) * (reduce ? 1 : 0.18);
            if (target === 1 && shown > 0.99) shown = 1;
            render();
            if (shown === 1) return finish();
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);

        // Background tabs pause rAF/GSAP: never leave the page locked behind the loader.
        const fallback = setTimeout(() => {
            cancelAnimationFrame(raf);
            exitTl?.kill();
            end();
        }, CAP_MS + 2000);

        return () => {
            cancelAnimationFrame(raf);
            clearTimeout(fallback);
            introTl?.kill();
            exitTl?.kill();
            window.removeEventListener('load', onLoad);
            html.style.overflow = '';
        };
    }, []);

    if (done) return null;

    // Initial (pre-hydration) states are inline so the SSR'd screen never flashes the final layout.
    return (
        <div
            ref={rootRef}
            className="site-loader"
            role="status"
            aria-label="Loading portfolio"
            style={{ background: 'transparent', color: 'var(--text)', padding: 0, display: 'block' }}
        >
            <div aria-hidden="true">
                {/* Backdrop: six overlapping bars (no seams) that lift away on exit. */}
                {Array.from({ length: BARS }, (_, i) => (
                    <div
                        key={i}
                        data-bar=""
                        className="absolute inset-y-0 bg-bg will-change-transform"
                        style={{ left: `calc(${(i * 100) / BARS}% - 1px)`, width: `calc(${100 / BARS}% + 2px)` }}
                    >
                        <span data-edge="" className="absolute inset-x-0 bottom-0 h-[2px] bg-gold-text" style={{ opacity: 0, visibility: 'hidden' }} />
                    </div>
                ))}

                <div
                    data-wash=""
                    className="absolute inset-0"
                    style={{ background: 'radial-gradient(80% 55% at 50% 115%, color-mix(in srgb, var(--purple) 32%, transparent), transparent 70%)' }}
                />

                <div className="absolute inset-0 flex flex-col justify-between px-5 pt-5 pb-6 text-[0.75rem] tracking-[0.14em] sm:px-8 sm:pt-7 md:text-[0.72rem] md:tracking-[0.22em] lg:px-12 lg:pt-9">
                    <div data-fade="" className="flex justify-between gap-4 text-muted" style={{ opacity: 0 }}>
                        <span>Portfolio</span>
                        <span>Davao City, PH</span>
                    </div>

                    <div>
                        <svg data-logo="" viewBox="0 0 64 64" className="h-12 w-12 sm:h-16 sm:w-16" style={{ opacity: 0 }} focusable="false">
                            <path d={LOGO_INK_D} fill="var(--purple-bright)" fillOpacity="0" stroke="var(--purple-bright)" strokeWidth="0.6" strokeLinejoin="round" />
                            <path d={LOGO_ACCENT_D} fill="var(--gold)" fillOpacity="0" stroke="var(--gold)" strokeWidth="0.6" strokeLinejoin="round" />
                        </svg>

                        <p className="mt-5 font-display text-[clamp(3rem,14vw,8rem)] leading-[0.92] tracking-normal sm:mt-7 max-lg:landscape:mt-3 max-lg:landscape:text-[3.25rem]">
                            {NAME_LINES.map((line, li) => (
                                <span key={li} className="block overflow-hidden py-[0.04em]">
                                    <span className={`block whitespace-nowrap ${li === 1 ? 'text-outline' : 'text-text'}`}>
                                        {Array.from(line).map((ch, ci) => (
                                            <span key={ci} data-char="" className="inline-block will-change-transform" style={{ transform: 'translateY(120%)' }}>
                                                {ch === ' ' ? ' ' : ch}
                                            </span>
                                        ))}
                                    </span>
                                </span>
                            ))}
                        </p>

                        <p data-fade="" className="mt-4 text-muted sm:mt-6" style={{ opacity: 0 }}>
                            {profile.title}
                        </p>
                    </div>

                    <div className="flex items-end justify-between gap-4">
                        <span data-fade="" className="mb-2 text-muted" style={{ opacity: 0 }}>
                            Loading
                        </span>
                        <span className="block overflow-hidden">
                            <span data-counter="" className="flex items-start font-display leading-none tracking-normal text-gold-text">
                                <span ref={pctRef} className="min-w-[3ch] text-right text-[clamp(4.5rem,17vw,11rem)] tabular-nums max-lg:landscape:text-[4.5rem]">
                                    00
                                </span>
                                <span className="ml-1 font-mono text-[0.75rem] text-muted sm:text-xs">%</span>
                            </span>
                        </span>
                    </div>
                </div>

                {/* Progress rule along the bottom edge (handed over to the bars' edges on exit). */}
                <span className="absolute inset-x-0 bottom-0 h-px bg-line" data-rule="" />
                <span
                    ref={lineRef}
                    data-rule=""
                    className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gold-text"
                    style={{ transform: 'scaleX(0)' }}
                />
            </div>
        </div>
    );
}
