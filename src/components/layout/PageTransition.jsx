'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { gsap, ScrollTrigger, prefersReducedMotion } from '@/lib/gsap';
import { sound } from '@/lib/sound';
import { variants, variantFor } from './transitions';

// 3D route transitions, mounted once in the root layout (persists across routes).
// Each destination gets its own variant (see ./transitions): cover the page → navigate
// behind the cover → wait for the new page to paint → reveal it.
// Trigger with goTo(href, label) — Navbar and Footer do this for their route links.

const EVENT = 'page:go';
const SAFETY_MS = 2500; // route committed but never "arrived" → reveal anyway after this
const STALL_MS = 6000; // route still loading after SAFETY_MS → wait this much longer, then hard-navigate
const ORIGIN_TTL = 1500; // a pointerdown older than this isn't the click that started the transition
const ARRIVING_KEY = 'pt-arriving'; // + window.__ptArriving: tells the home Loader to skip its intro
const pace = () => (window.innerWidth < 1024 ? 1.25 : 1); // a little quicker on phones and tablets
let mounted = false;

// Arrival flags for the Loader (it clears them itself when it consumes them).
const setArriving = (on) => {
    window.__ptArriving = on;
    try {
        if (on) sessionStorage.setItem(ARRIVING_KEY, '1');
        else sessionStorage.removeItem(ARRIVING_KEY);
    } catch {}
};

export function goTo(href, label = '') {
    if (!mounted) return window.location.assign(href);
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { href, label } }));
}

export default function PageTransition() {
    const router = useRouter();
    const pathname = usePathname();
    const wrappers = useRef({});
    // phase: 'idle' | 'covering' | 'covered' | 'arriving' | 'revealing'
    const state = useRef({ phase: 'idle', href: null, target: null, hash: '', variant: null, root: null, tl: null, timer: 0, raf: 0, origin: null, height: 0 });

    // Clear everything: no overlay, no timers. Safe to call at any point.
    const hide = () => {
        const s = state.current;
        clearTimeout(s.timer);
        cancelAnimationFrame(s.raf);
        s.tl?.kill();
        s.tl = null;
        s.phase = 'idle';
        s.target = null;
        s.variant = null;
        s.root = null;
        setArriving(false);
        Object.values(wrappers.current).forEach((el) => el && (el.style.display = 'none'));
    };

    const finish = () => {
        const { height } = state.current;
        hide();
        // Re-measuring freezes the page for a moment, so only do it if the layout moved during the reveal.
        if (document.documentElement.scrollHeight !== height) ScrollTrigger.refresh();
        // Screen readers: start reading the new page's content (without scrolling to it).
        const main = document.getElementById('main-content');
        if (!main) return;
        if (!main.hasAttribute('tabindex')) {
            main.setAttribute('tabindex', '-1');
            main.style.outline = 'none';
        }
        main.focus({ preventScroll: true });
    };

    // New page is in place (or the safety timer fired): settle layout while covered, then reveal.
    const settle = () => {
        const s = state.current;
        if (s.phase !== 'covered' && s.phase !== 'arriving') return;
        clearTimeout(s.timer);
        s.phase = 'revealing';
        ScrollTrigger.refresh(); // pinned sections measure the new page before it's seen
        const el = s.hash && document.getElementById(s.hash);
        if (el) el.scrollIntoView({ block: 'start' });
        else window.scrollTo(0, 0);
        s.height = document.documentElement.scrollHeight;
        try {
            s.tl = gsap.timeline({ onComplete: finish }).add(s.variant.reveal(s.root)).timeScale(pace());
        } catch {
            finish();
        }
    };

    // Safety timer fired while still covered. If the route hasn't committed yet (e.g. a first visit
    // that the dev server is still compiling), keep the cover up instead of revealing the old page —
    // that read as "the click did nothing". Last resort: a full navigation to the target.
    const stall = () => {
        const s = state.current;
        if (s.phase !== 'covered') return;
        if (window.location.pathname === s.target) return settle();
        s.timer = setTimeout(() => {
            if (state.current.phase === 'covered') window.location.assign(s.href);
        }, STALL_MS);
    };

    // Two frames after the route commits, the new page has painted behind the cover.
    const arrive = () => {
        const s = state.current;
        clearTimeout(s.timer);
        s.phase = 'arriving';
        s.raf = requestAnimationFrame(() => (s.raf = requestAnimationFrame(settle)));
    };

    useEffect(() => {
        mounted = true;
        const s = state.current;

        const onGo = (e) => {
            const { href, label = '' } = e.detail ?? {};
            if (!href || s.phase !== 'idle') return; // a second click while running is ignored
            const url = new URL(href, window.location.href);
            if (url.origin !== window.location.origin) return window.location.assign(href);
            if (url.pathname === window.location.pathname) return;
            if (prefersReducedMotion()) return router.push(href);

            const variant = variantFor(url.pathname);
            const root = variant && wrappers.current[variant.name];
            if (!root) return router.push(href);

            router.prefetch(url.pathname + url.search);
            const recent = s.origin && performance.now() - s.origin.t < ORIGIN_TTL;
            const origin = recent ? { x: s.origin.x, y: s.origin.y } : null;
            s.origin = null;

            Object.assign(s, { phase: 'covering', href, target: url.pathname, hash: decodeURIComponent(url.hash.slice(1)), variant, root });
            const labelEl = root.querySelector('[data-pt-label]');
            if (labelEl) labelEl.textContent = label;
            root.style.display = 'block';
            sound.slide(1);

            const onCovered = () => {
                s.phase = 'covered';
                setArriving(true); // the home Loader skips its intro for in-app arrivals
                s.timer = setTimeout(stall, SAFETY_MS);
                router.push(s.href, { scroll: true });
            };
            try {
                s.tl = gsap.timeline({ onComplete: onCovered }).add(variant.cover(root, { origin })).timeScale(pace());
            } catch {
                hide();
                router.push(href);
            }
        };

        // Where the transition was triggered from; keyboard activation → no origin.
        const onPointer = (e) => (s.origin = { x: e.clientX, y: e.clientY, t: performance.now() });
        const onKey = () => (s.origin = null);
        // Back/forward mid-transition (or a covered page restored from the browser's back cache):
        // drop the overlay so it can never stick over the page.
        const onPop = () => s.phase !== 'idle' && hide();

        window.addEventListener(EVENT, onGo);
        window.addEventListener('pointerdown', onPointer, true);
        window.addEventListener('keydown', onKey, true);
        window.addEventListener('popstate', onPop);
        window.addEventListener('pageshow', onPop);
        return () => {
            mounted = false;
            window.removeEventListener(EVENT, onGo);
            window.removeEventListener('pointerdown', onPointer, true);
            window.removeEventListener('keydown', onKey, true);
            window.removeEventListener('popstate', onPop);
            window.removeEventListener('pageshow', onPop);
            hide();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router]);

    // Route changed: arrive if it's the one we covered for; any other change clears the overlay.
    useEffect(() => {
        const s = state.current;
        if (s.phase === 'covered' && pathname === s.target) arrive();
        else if (s.phase === 'covering' || (s.phase === 'covered' && pathname !== s.target)) hide();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname]);

    return variants.map(({ name, Layer }) => (
        <div
            key={name}
            ref={(el) => {
                wrappers.current[name] = el;
            }}
            data-pt={name}
            aria-hidden="true"
            className="fixed inset-0 z-[90] hidden overflow-hidden" // not rendered at rest, so the idle layers cost nothing
        >
            <Layer />
        </div>
    ));
}
