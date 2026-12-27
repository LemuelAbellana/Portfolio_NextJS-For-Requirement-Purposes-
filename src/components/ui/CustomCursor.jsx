'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';

const INTERACTIVE = 'a, button, [role="button"], input, textarea, select, label, [data-cursor]';

// Gold dot + trailing gold ring that turns purple over interactive targets
// (.cursor-ring[data-hover] in globals.css). Driven only by pointer movement (no idle loop).
// Native cursor stays visible; desktop pointers only, off for reduced motion.
export default function CustomCursor() {
    const [enabled, setEnabled] = useState(false);
    const dotRef = useRef(null);
    const ringRef = useRef(null);

    useEffect(() => {
        setEnabled(window.matchMedia('(hover: hover) and (pointer: fine)').matches && !prefersReducedMotion());
    }, []);

    useEffect(() => {
        if (!enabled) return;
        const dot = dotRef.current;
        const ring = ringRef.current;
        gsap.set([dot, ring], { xPercent: -50, yPercent: -50 });
        const dotX = gsap.quickTo(dot, 'x', { duration: 0.1 });
        const dotY = gsap.quickTo(dot, 'y', { duration: 0.1 });
        const ringX = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3.out' });
        const ringY = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3.out' });
        let hovering = false;
        let shown = false;

        const onMove = (e) => {
            dotX(e.clientX);
            dotY(e.clientY);
            ringX(e.clientX);
            ringY(e.clientY);
            if (!shown) {
                shown = true;
                gsap.to([dot, ring], { autoAlpha: 1, duration: 0.2, overwrite: 'auto' });
            }
            const over = !!e.target.closest?.(INTERACTIVE);
            if (over !== hovering) {
                hovering = over;
                ring.toggleAttribute('data-hover', over); // purple ring + tint come from .cursor-ring in globals.css
                gsap.to(ring, { scale: over ? 1.9 : 1, duration: 0.3, ease: 'power3.out' });
                gsap.to(dot, { scale: over ? 0 : 1, duration: 0.2 });
            }
        };
        const onLeave = () => {
            shown = false;
            gsap.to([dot, ring], { autoAlpha: 0, duration: 0.2, overwrite: 'auto' });
        };

        window.addEventListener('pointermove', onMove, { passive: true });
        document.documentElement.addEventListener('mouseleave', onLeave);
        return () => {
            window.removeEventListener('pointermove', onMove);
            document.documentElement.removeEventListener('mouseleave', onLeave);
            gsap.killTweensOf([dot, ring]);
        };
    }, [enabled]);

    if (!enabled) return null;

    const base = 'pointer-events-none fixed left-0 top-0 z-[9999] rounded-full opacity-0 invisible';
    return (
        <>
            <div ref={dotRef} aria-hidden="true" className={`${base} h-1.5 w-1.5 bg-gold-text`} />
            <div ref={ringRef} aria-hidden="true" className={`${base} cursor-ring h-8 w-8 border border-gold-text`} />
        </>
    );
}
