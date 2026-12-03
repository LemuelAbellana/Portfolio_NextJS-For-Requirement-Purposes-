'use client';

import { useLayoutEffect, useRef } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { gsap, ScrollTrigger, SplitText, prefersReducedMotion } from '@/lib/gsap';
import Button from '@/components/ui/Button';
import Signature from '@/components/ui/Signature';
import PlayerCard from '@/components/ui/PlayerCard';
import { availability, valueProp, heroInfo, credibility } from '@/data/hero';

// Editorial-poster hero. lg+: two columns — copy (with the giant name) on the
// left, a trading-card-style PlayerCard on the right. Below lg the card stacks
// under the copy at a smaller size.
const LINE_MASK = 'block pb-[0.06em] [clip-path:inset(-0.3em_-0.15em_0_-0.15em)]';
// A slightly heavier, size-aware stroke so the hollow surname stays legible.
const OUTLINE_STROKE = { WebkitTextStrokeWidth: 'clamp(1.5px, 0.016em, 2.5px)' };

export default function HeroSection() {
    const rootRef = useRef(null);
    const magnetRef = useRef(null);

    // Intro: surname chars rise once the loader has finished; the first name signs itself on a loop.
    useLayoutEffect(() => {
        if (prefersReducedMotion()) return;
        let split;
        let fallback;
        // The signature is revealed between two slanted edges that move left to right like a pen:
        // `write` uncovers the ink, then `erase` follows it off. The slant matches the italic script.
        const sigEl = rootRef.current?.querySelector('[data-sig]');
        const SLANT = 7; // % of width the edge leans
        const pen = { erase: -20, write: -20 };
        const renderPen = () => {
            if (!sigEl) return;
            const { erase: e, write: w } = pen;
            sigEl.style.clipPath = `polygon(${e + SLANT}% -30%, ${w + SLANT}% -30%, ${w - SLANT}% 130%, ${e - SLANT}% 130%)`;
        };
        const ctx = gsap.context(() => {
            split = SplitText.create('[data-hero-line]', { type: 'chars', aria: 'none' });
            gsap.set(split.chars, { yPercent: 125 });
            // Signature starts unwritten (see the pen loop below).
            renderPen();
            gsap.set('[data-sig-flourish]', { drawSVG: '0%' });
            gsap.set('[data-hero-fade]', { autoAlpha: 0, y: 24 });
            gsap.set('[data-hero-card]', { autoAlpha: 0, y: 80, rotationY: -14, rotationZ: 2, transformPerspective: 1100 });
        }, rootRef);

        let played = false;
        let alive = true;
        const start = () => {
            if (played || !alive) return;
            played = true;
            ctx.add(() => {
                gsap.timeline({ defaults: { ease: 'power4.out' } })
                    .to(split.chars, { yPercent: 0, duration: 1.1, stagger: 0.035 }, 0.5)
                    .to('[data-hero-fade]', { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08 }, 1.2)
                    // Card rises and turns in once, alongside the copy.
                    .to('[data-hero-card]', { autoAlpha: 1, y: 0, rotationY: 0, rotationZ: 0, duration: 1.2, ease: 'power3.out', clearProps: 'transform' }, 0.3);

                // Signature loop: written left to right like a pen, flourish underneath, held for 3s,
                // then wiped away left to right the same way, and signed again.
                const sig = gsap
                    .timeline({ repeat: -1, repeatDelay: 0.4 })
                    .set(pen, { write: -20, erase: -20, onComplete: renderPen }, 0)
                    .to(pen, { write: 120, duration: 1.9, ease: 'power1.inOut', onUpdate: renderPen }, 0)
                    .fromTo('[data-sig-flourish]', { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: 0.6, ease: 'power2.inOut' }, 1.6)
                    .to(pen, { erase: 120, duration: 1.2, ease: 'power1.in', onUpdate: renderPen }, '+=3')
                    .to('[data-sig-flourish]', { drawSVG: '100% 100%', duration: 0.5, ease: 'power1.in' }, '<0.5');

                // Don't keep signing while the hero is off screen.
                ScrollTrigger.create({
                    trigger: rootRef.current,
                    start: 'top bottom',
                    end: 'bottom top',
                    onToggle: (self) => (self.isActive ? sig.resume() : sig.pause()),
                });
            });
        };
        // Wait for webfonts so the signature is measured at its real size before it is drawn.
        const play = () => (document.fonts ? document.fonts.ready.then(start) : start());

        const introSeen = window.__introDone || document.documentElement.hasAttribute('data-intro-seen');
        if (introSeen) play();
        else {
            window.addEventListener('intro-done', play, { once: true });
            fallback = setTimeout(play, 4000); // never leave the hero hidden
        }

        return () => {
            alive = false;
            window.removeEventListener('intro-done', play);
            clearTimeout(fallback);
            ctx.revert();
            split?.revert();
            if (sigEl) sigEl.style.clipPath = '';
        };
    }, []);

    // Magnetic primary CTA (desktop pointers only).
    useLayoutEffect(() => {
        const el = magnetRef.current;
        if (!el || prefersReducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
        const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
        const onMove = (e) => {
            const r = el.getBoundingClientRect();
            xTo((e.clientX - (r.left + r.width / 2)) * 0.35);
            yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
        };
        const onLeave = () => {
            xTo(0);
            yTo(0);
        };
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerleave', onLeave);
        return () => {
            el.removeEventListener('pointermove', onMove);
            el.removeEventListener('pointerleave', onLeave);
            gsap.set(el, { clearProps: 'transform' });
        };
    }, []);

    return (
        <section id="home" ref={rootRef} aria-label="Introduction" className="relative flex min-h-[100svh] flex-col pt-28 pb-8 md:pt-32 lg:pb-10">
            <div className="container-x flex flex-1 flex-col justify-end">
                <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_clamp(17rem,24vw,21rem)] lg:items-end lg:gap-14 xl:gap-20">
                    <div className="min-w-0">
                        <p data-hero-fade className="flex items-center gap-3 font-mono text-[0.7rem] uppercase tracking-[0.22em] text-muted sm:text-xs">
                            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                                <span className="absolute -inset-1 rounded-full bg-emerald-500/25" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                            </span>
                            {availability}
                        </p>

                        <h1
                            aria-label="Lemuel Abellana"
                            className="mt-6 font-display text-[clamp(4rem,19vw,10rem)] uppercase leading-[0.9] tracking-tight text-text lg:text-[clamp(6rem,10.5vw,10rem)]"
                        >
                            {/* Masks for the char rise: clip only the bottom edge (negative top/sides)
                                so tall glyphs and the outline stroke are never cut off. */}
                            <span className="block normal-case" aria-hidden="true">
                                <Signature text="Lemuel" className="-mb-[0.12em] -ml-[0.05em] block h-[1.6em] w-auto max-w-full text-text" />
                            </span>
                            <span className={`${LINE_MASK} -mt-[0.08em]`} aria-hidden="true">
                                <span data-hero-line className="text-outline block" style={OUTLINE_STROKE}>
                                    Abellana
                                </span>
                            </span>
                        </h1>

                        <p data-hero-fade className="mt-7 max-w-xl text-lg leading-relaxed text-text md:text-xl">
                            {valueProp}
                        </p>

                        <div data-hero-fade className="mt-8 flex flex-wrap items-center gap-3">
                            <span ref={magnetRef} className="inline-block">
                                <Button href="#contact" size="lg">
                                    Start a project <ArrowUpRight aria-hidden="true" />
                                </Button>
                            </span>
                            <Button href="#projects" variant="outline" size="lg">
                                See my work <ArrowDownRight aria-hidden="true" />
                            </Button>
                        </div>

                        <dl data-hero-fade className="mt-10 grid gap-x-8 gap-y-4 sm:grid-cols-3">
                            {heroInfo.map((item) => (
                                <div key={item.label} className="border-l border-line pl-4">
                                    <dt className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-gold-text">{item.label}</dt>
                                    <dd className="mt-1 text-sm text-text">{item.value}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>

                    <div data-hero-card className="mx-auto w-full max-w-[17.5rem] sm:max-w-[19rem] lg:mx-0 lg:max-w-none">
                        <PlayerCard />
                    </div>
                </div>

                <ul
                    data-hero-fade
                    aria-label="Highlights"
                    className="mt-12 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-5 font-mono text-[0.68rem] uppercase tracking-[0.18em] text-muted"
                >
                    {credibility.map((item, i) => (
                        <li key={item} className="flex items-center gap-4">
                            {i > 0 && (
                                <span className="text-gold-text" aria-hidden="true">
                                    ✦
                                </span>
                            )}
                            {item}
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
