'use client';

import { useEffect, useRef } from 'react';

// Thin gold → purple bar pinned to the top edge; scaleX = how far the page is scrolled.
// The gradient is stretched with the bar, so it always ends on purple.
export default function ScrollProgress() {
    const barRef = useRef(null);

    useEffect(() => {
        let max = 0;
        const update = () => {
            const p = max > 0 ? window.scrollY / max : 0;
            if (barRef.current) barRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, p))})`;
        };
        const measure = () => {
            max = document.documentElement.scrollHeight - window.innerHeight;
            update();
        };
        // The page height is measured only when it changes, never while scrolling. Fires once on observe.
        const ro = new ResizeObserver(measure);
        ro.observe(document.body);
        window.addEventListener('scroll', update, { passive: true }); // the browser sends one per frame
        window.addEventListener('resize', measure, { passive: true });
        return () => {
            ro.disconnect();
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', measure);
        };
    }, []);

    return (
        <div
            ref={barRef}
            aria-hidden="true"
            className="pointer-events-none fixed left-0 top-0 z-[60] will-change-transform h-[2px] w-full origin-left bg-linear-to-r from-gold via-gold to-purple-bright"
            style={{ transform: 'scaleX(0)' }}
        />
    );
}
