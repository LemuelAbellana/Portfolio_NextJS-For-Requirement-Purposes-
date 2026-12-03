'use client';

// One place to register GSAP plugins. All of these ship free with gsap >= 3.13.
// Import from here (not from 'gsap' directly) so plugins are always registered:
//   import { gsap, ScrollTrigger, SplitText, DrawSVGPlugin, prefersReducedMotion } from '@/lib/gsap';
// In components, create animations inside gsap.context(() => { ... }, ref) in a
// useLayoutEffect/useEffect and call ctx.revert() on cleanup.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

if (typeof window !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);
}

export { gsap, ScrollTrigger, SplitText, DrawSVGPlugin };

export const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const fadeInUp = (targets, overrides = {}) =>
    gsap.fromTo(targets, { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.12, ...overrides });

export const revealOnScroll = (trigger, targets, options = {}) =>
    ScrollTrigger.create({
        trigger,
        start: options.start ?? 'top 80%',
        once: true,
        onEnter: () => fadeInUp(targets, options.animation ?? {}),
    });
