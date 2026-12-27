'use client';

import { useLayoutEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap';
import MiniStage from '@/components/three/MiniStage';
import buildChess, { MOVES, moveAt } from '@/components/three/models/chess';

/**
 * Achievements → Experience bridge, in the language of a chessboard. A sticky stage (no pin): an 8×8
 * board rises tile by tile in a diagonal wave as a gold frame draws round it, the gold king glides
 * onto b1 and advances one square at a time along the diagonal (a notation readout keeps score),
 * then the camera tilts up off the board while the tiles fold away and fade into the page, handing
 * off to "Where I lead". One line of copy rises out of a mask above the board and leaves before
 * the tilt.
 *
 * One scrubbed ScrollTrigger drives everything (fully reversible): it writes progress 0..1 into pRef
 * (read by MiniStage → models/chess.js, which owns the eased 3D choreography) and runs the DOM layers
 * on the same timeline. It starts while the bridge is still rising into view (top 50%) so the board
 * is already assembling when the stage sticks. Phones and tablets: a shorter stage that starts sooner,
 * with "Where I lead" pulled up under its fading end, so no screen is empty. Reduced motion: a one-screen block, board at rest
 * (progress 0.5: king on d3), copy and readout static.
 */

const LINE = [
    { text: 'Leading' },
    { text: 'is' },
    { text: 'a' },
    { text: 'long', accent: true },
    { text: 'game.', accent: true },
];

const REST = moveAt(0.5);
const stateOf = (k, i) => (k < i ? 'past' : k === i ? 'now' : 'next');

export default function LeadBridge() {
    const root = useRef(null);
    const pRef = useRef(0.5);

    useLayoutEffect(() => {
        const el = root.current;
        if (!el) return;
        const mm = gsap.matchMedia();
        mm.add({ motion: '(prefers-reduced-motion: no-preference)', desktop: '(min-width: 1024px) and (min-height: 501px)' }, (ctx) => {
            const { motion, desktop } = ctx.conditions;
            if (!motion) return;
            const q = gsap.utils.selector(el);
            const marks = q('[data-move]');
            const setMove = (i) => marks.forEach((m, k) => (m.dataset.state = stateOf(k, i)));
            let shown = null;
            const proxy = { p: 0 };
            pRef.current = 0;

            const tl = gsap.timeline({
                defaults: { ease: 'none' },
                scrollTrigger: { trigger: el, start: desktop ? 'top 50%' : 'top 75%', end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true },
            });
            gsap.set(q('[data-word]'), { yPercent: 115 }); // the staggered fromTo below only hides the first word until it plays
            // The 3D board + king (eases live in the model) and the notation readout that follows it.
            tl.to(
                proxy,
                {
                    p: 1,
                    duration: 1,
                    onUpdate: () => {
                        pRef.current = proxy.p;
                        const i = moveAt(proxy.p);
                        if (i !== shown) setMove((shown = i));
                    },
                },
                0
            );
            // The line rises word by word out of its mask as the board starts to assemble…
            tl.fromTo(q('[data-word]'), { yPercent: 115 }, { yPercent: 0, duration: 0.12, ease: 'power3.out', stagger: 0.022 }, 0.03);
            tl.fromTo(q('[data-caption]'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.1, ease: 'power2.out' }, 0.3);
            // …and leaves upward once the king reaches g6, before the camera tilts away.
            tl.to(q('[data-word]'), { yPercent: -115, duration: 0.08, ease: 'power2.in', stagger: 0.015 }, 0.68);
            tl.to(q('[data-caption]'), { opacity: 0, y: -12, duration: 0.08, ease: 'power1.in' }, 0.7);
            // Safety net: by now the board has faded to the page colour; the stage itself bows out.
            tl.to(q('[data-stage]'), { opacity: 0, duration: 0.05, ease: 'power1.inOut' }, 0.945);

            return () => {
                pRef.current = 0.5;
                setMove(REST);
            };
        });
        return () => mm.revert();
    }, []);

    return (
        <section ref={root} aria-hidden="true" className="pointer-events-none relative -mb-[38svh] h-[165svh] select-none [@media(min-width:1024px)_and_(min-height:501px)]:mb-0 [@media(min-width:1024px)_and_(min-height:501px)]:h-[230vh] motion-reduce:mb-0 motion-reduce:h-svh!">
            <div className="sticky top-0 h-svh overflow-hidden">
                <div data-stage className="pointer-events-none absolute inset-0">
                    <MiniStage build={buildChess} progressRef={pRef} label="A gold chess king crossing a chessboard" className="absolute inset-0" />
                </div>

                {/* One line, above the board (the king walks the lower half of the frame). */}
                <div className="absolute inset-x-0 top-[11svh] md:top-[10svh]">
                    <p className="container-x font-display text-[clamp(2.6rem,7.2vw,6.5rem)] uppercase leading-none tracking-tight text-text">
                        {LINE.map((w, i) => (
                            <span key={w.text}>
                                <span className="inline-block overflow-hidden pb-[0.06em] pt-[0.04em] align-top">
                                    <span data-word className={`inline-block ${w.accent ? 'text-gold-text' : ''}`}>
                                        {w.text}
                                    </span>
                                </span>
                                {i < LINE.length - 1 && ' '}
                            </span>
                        ))}
                    </p>
                </div>

                {/* Scroll-linked notation: the square the king stands on lights gold, the ones behind it dim. */}
                <div data-caption className="absolute inset-x-0 bottom-8 md:bottom-12">
                    <div className="container-x flex flex-wrap items-center justify-between gap-x-6 gap-y-2 font-mono text-xs uppercase tracking-[0.28em]">
                        <p className="flex items-center gap-3">
                            <span className="h-3.5 w-[3px] rounded-full bg-purple-bright" />
                            <span className="text-muted">K</span>
                            {MOVES.map((m, k) => (
                                <span
                                    key={m.sq}
                                    data-move
                                    data-state={stateOf(k, REST)}
                                    className="normal-case transition-colors duration-300 data-[state=next]:text-muted/35 data-[state=now]:text-gold-text data-[state=past]:text-muted motion-reduce:transition-none"
                                >
                                    {m.sq}
                                </span>
                            ))}
                        </p>
                        <p className="text-muted">Up next: where I lead</p>
                    </div>
                </div>
            </div>
        </section>
    );
}
