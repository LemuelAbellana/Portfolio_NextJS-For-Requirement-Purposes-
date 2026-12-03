'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';

const SEEN_KEY = 'lga-intro-seen'; // also read by the boot script in app/layout.jsx
const CAP_MS = 2500; // never block longer than this
const MIN_MS = 1100; // let the name fill read as a progress bar
const NAME = 'LEMUEL ABELLANA';

const statusFor = (p) => (p < 0.4 ? 'Warming up…' : p < 0.8 ? 'Lacing up…' : p < 1 ? 'Almost there…' : 'Ready.');

const announceDone = () => {
    window.__introDone = true;
    // Hide the SSR'd overlay via CSS on later client-side visits to "/" (no one-frame flash).
    document.documentElement.setAttribute('data-intro-seen', '');
    window.dispatchEvent(new Event('intro-done'));
};

// "Name as progress bar" intro, once per session. Styles: .site-loader in globals.css.
// Progress = fonts ready + window load, smoothed by time.
export default function Loader() {
    const [done, setDone] = useState(false);
    const rootRef = useRef(null);
    const pctRef = useRef(null);
    const statusRef = useRef(null);
    const fillRef = useRef(null);

    useEffect(() => {
        try {
            if (sessionStorage.getItem(SEEN_KEY)) {
                setDone(true);
                announceDone();
                return;
            }
        } catch {}

        const reduce = prefersReducedMotion();
        const root = document.documentElement;
        root.style.overflow = 'hidden';

        const signals = { fonts: !document.fonts, load: document.readyState === 'complete' };
        document.fonts?.ready.then(() => (signals.fonts = true));
        const onLoad = () => (signals.load = true);
        window.addEventListener('load', onLoad);

        const start = performance.now();
        let shown = 0;
        let raf = 0;
        let exitTween = null;

        const finish = () => {
            try {
                sessionStorage.setItem(SEEN_KEY, '1');
            } catch {}
            const end = () => {
                root.style.overflow = '';
                setDone(true);
                announceDone();
            };
            exitTween = reduce
                ? gsap.to(rootRef.current, { autoAlpha: 0, duration: 0.3, onComplete: end })
                : gsap.to(rootRef.current, { yPercent: -100, duration: 1, ease: 'power4.inOut', delay: 0.15, onComplete: end });
        };

        const tick = (now) => {
            const t = now - start;
            const ratio = Object.values(signals).filter(Boolean).length / 2;
            const ready = (ratio === 1 && t >= (reduce ? 0 : MIN_MS)) || t >= CAP_MS;
            // Time keeps the bar creeping; finished signals pull it forward.
            const target = ready ? 1 : Math.max(ratio, t / CAP_MS) * 0.9;
            shown += (target - shown) * (reduce ? 1 : 0.08);
            if (ready && shown > 0.995) shown = 1;
            if (pctRef.current) pctRef.current.textContent = `${String(Math.round(shown * 100)).padStart(3, '0')}%`;
            if (statusRef.current) statusRef.current.textContent = statusFor(shown);
            if (fillRef.current) fillRef.current.style.clipPath = `inset(0 ${(1 - shown) * 100}% 0 0)`;
            if (shown === 1) return finish();
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(raf);
            exitTween?.kill();
            window.removeEventListener('load', onLoad);
            root.style.overflow = '';
        };
    }, []);

    if (done) return null;

    return (
        <div ref={rootRef} className="site-loader" role="status" aria-label="Loading portfolio">
            <div className="site-loader-row" aria-hidden="true">
                <span>Lemuel Abellana — Portfolio</span>
                <span>Davao City, PH</span>
            </div>
            <div aria-hidden="true">
                <div className="site-loader-row">
                    <span ref={statusRef}>Warming up…</span>
                    <span ref={pctRef} className="site-loader-pct">
                        000%
                    </span>
                </div>
                <div className="site-loader-name">
                    <span className="outline">{NAME}</span>
                    <span ref={fillRef} className="fill">
                        {NAME}
                    </span>
                </div>
            </div>
        </div>
    );
}
