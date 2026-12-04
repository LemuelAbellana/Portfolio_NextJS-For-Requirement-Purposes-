'use client';

import { useEffect, useRef } from 'react';

// Thin gold → purple bar pinned to the top edge; scaleX = how far the page is scrolled.
// The gradient is stretched with the bar, so it always ends on purple.
export default function ScrollProgress() {
    const barRef = useRef(null);

    useEffect(() => {
        let raf = 0;
        const update = () => {
            raf = 0;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            const p = max > 0 ? window.scrollY / max : 0;
            if (barRef.current) barRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, p))})`;
        };
        // Coalesce scroll/resize events into one write per frame.
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(update);
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
        };
    }, []);

    return (
        <div
            ref={barRef}
            aria-hidden="true"
            className="pointer-events-none fixed left-0 top-0 z-[60] h-[2px] w-full origin-left bg-linear-to-r from-gold via-gold to-purple-bright"
            style={{ transform: 'scaleX(0)' }}
        />
    );
}
