'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { gsap, SplitText, prefersReducedMotion } from '@/lib/gsap';
import SectionHeader from '@/components/ui/SectionHeader';
import Logo from '@/components/ui/Logo';
import Terminal from '@/components/ui/Terminal';
import { profile } from '@/data/profile';
import { projects } from '@/data/projects';

const facts = [
    { value: '2+ yrs', label: 'Lead Software Engineer, University of the Immaculate Conception' },
    { value: String(projects.length), label: 'Projects across web, mobile & design' },
    { value: 'DOST-SEI', label: 'Scholarship awardee' },
    { value: 'Remote', label: 'Friendly — based in Davao City', tone: 'purple' },
];

// Card faces: hide the side turned away (Safari needs the prefix).
const FACE = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Live CLI session in the About terminal. Keep it honest: everything comes from src/data.
// Module-level so the Terminal's step list is built once.
const terminalScript = [
    { cmd: 'whoami', out: [{ text: profile.name, tone: 'gold' }, profile.title, { text: 'leads: University of the Immaculate Conception dev team · TUN-AN (startup)', tone: 'muted' }] },
    { cmd: 'cat stack.txt', out: ['Next.js · Laravel · Flutter · Rust · n8n'] },
    { cmd: 'ls projects | head -n 5', out: projects.slice(0, 5).map((p) => slug(p.name)) },
    { cmd: 'echo $STATUS', out: [{ text: 'available for projects', tone: 'gold' }] },
];

export default function AboutSection() {
    const rootRef = useRef(null);
    const [photoOk, setPhotoOk] = useState(true);

    useLayoutEffect(() => {
        // Phones and tablets: these redraw the page on every frame, so they are left out there (the statement uses .rise).
        if (prefersReducedMotion() || window.matchMedia('(max-width: 1023.98px)').matches) return;
        let split;
        const ctx = gsap.context(() => {
            // 3D stage frame (the model itself is drawn by ModelFlight): a clip-path wipe up from the bottom.
            gsap.timeline({ scrollTrigger: { trigger: '[data-about-frame]', start: 'top 80%', once: true } })
                .fromTo('[data-about-frame]', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power4.inOut' })
                // Court lines behind the stage draw in once, slightly after the wipe starts.
                .fromTo('[data-about-court]', { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.6, ease: 'power2.inOut', stagger: 0.15 }, 0.35);

            // Statement: words brighten from muted to full as you scroll through it.
            split = SplitText.create('[data-about-statement]', { type: 'words' });
            gsap.fromTo(
                split.words,
                { opacity: 0.22 },
                { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '[data-about-statement]', start: 'top 80%', end: 'bottom 45%', scrub: true } }
            );
        }, rootRef);
        return () => {
            ctx.revert();
            split?.revert();
        };
    }, []);

    return (
        <section id="about" ref={rootRef} className="section" aria-labelledby="about-title">
            <div className="container-x">
                <SectionHeader id="about-title" number="01" eyebrow="About" title="The developer behind the work" />

                <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
                    {/* 3D stage */}
                    <div className="relative mx-auto w-full max-w-md lg:col-span-5 lg:mx-0 lg:max-w-none">
                        <div data-about-stage className="relative isolate lg:sticky lg:top-28">
                            {/* Court-line fragments peeking out behind the stage: centre circle (top right), three-point arc (bottom left). */}
                            <svg
                                aria-hidden="true"
                                focusable="false"
                                viewBox="0 0 400 500"
                                className="pointer-events-none absolute -inset-4 -z-10 h-[calc(100%+2rem)] w-[calc(100%+2rem)] overflow-visible md:-inset-8 md:h-[calc(100%+4rem)] md:w-[calc(100%+4rem)]"
                            >
                                {/* Centre circle in purple, three-point arc in gold. */}
                                <g fill="none" strokeWidth="1.5" strokeLinecap="round" className="stroke-purple-bright/70">
                                    <path data-about-court d="M300 50H460" />
                                    <path data-about-court d="M380 -6A56 56 0 1 0 380 106A56 56 0 1 0 380 -6" />
                                    <path data-about-court d="M380 32A18 18 0 1 0 380 68A18 18 0 1 0 380 32" />
                                </g>
                                <g fill="none" strokeWidth="1.5" strokeLinecap="round" className="stroke-gold-text/50">
                                    <path data-about-court d="M-20 280V410A110 110 0 0 0 90 520H160" />
                                </g>
                            </svg>
                            {/* Two-sided card. Front: ModelFlight docks the 3D LA monogram here (the canvas is a
                                fixed overlay; the SVG logo shows until it is live). Back: the portrait. On scroll
                                ModelFlight turns the card over (data-about-card). Reduced motion / no WebGL
                                (data-live="off"): no flip, the portrait is the front. */}
                            <div
                                data-model-slot="about"
                                className="group relative aspect-square touch-pan-y select-none [perspective:1400px] data-[live=on]:cursor-grab data-[live=on]:active:cursor-grabbing"
                            >
                                <div data-about-card className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}>
                                    {/* Front */}
                                    <div
                                        role="img"
                                        aria-label="LA monogram of Lemuel Abellana"
                                        className="absolute inset-0 group-data-[live=off]:hidden motion-reduce:hidden"
                                        style={FACE}
                                    >
                                        <div
                                            data-about-frame
                                            aria-hidden="true"
                                            className="absolute inset-0 overflow-hidden rounded-[1.75rem] border border-gold/60 bg-elev bg-[radial-gradient(circle_at_50%_45%,color-mix(in_oklab,var(--purple)_28%,transparent),transparent_65%)]"
                                        />
                                        <div aria-hidden="true" className="absolute inset-0 grid place-items-center group-data-[live=on]:invisible">
                                            <Logo className="h-auto w-[83%]" />
                                        </div>
                                        <span
                                            aria-hidden="true"
                                            className="pointer-events-none absolute bottom-4 left-1/2 hidden -translate-x-1/2 font-mono text-[0.75rem] uppercase tracking-[0.22em] text-muted lg:text-[0.65rem] group-data-[live=on]:block"
                                        >
                                            Drag to spin
                                        </span>
                                    </div>
                                    {/* Back: the portrait (pre-turned; shown as the front when there is no flip) */}
                                    <div
                                        className="absolute inset-0 overflow-hidden rounded-[1.75rem] border border-gold/60 bg-elev [transform:rotateY(180deg)] group-data-[live=off]:[transform:none] motion-reduce:[transform:none]"
                                        style={FACE}
                                    >
                                        {photoOk ? (
                                            <>
                                                <img
                                                    src="/assets/images/gomz-dark.webp"
                                                    alt="Portrait of Lemuel G. Abellana"
                                                    className="h-full w-full object-cover [[data-theme=light]_&]:hidden"
                                                    loading="lazy"
                                                    decoding="async"
                                                    onError={() => setPhotoOk(false)}
                                                />
                                                <img
                                                    src="/assets/images/gomz-light.webp"
                                                    alt="Portrait of Lemuel G. Abellana"
                                                    className="hidden h-full w-full object-cover [[data-theme=light]_&]:block"
                                                    loading="lazy"
                                                    decoding="async"
                                                    onError={() => setPhotoOk(false)}
                                                />
                                            </>
                                        ) : (
                                            <div role="img" aria-label="Lemuel G. Abellana" className="grid h-full w-full place-items-center">
                                                <span className="text-outline font-display text-[clamp(5rem,16vw,9rem)] leading-none">LGA</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <span aria-hidden="true" className="text-outline pointer-events-none absolute -bottom-8 -right-3 font-display text-[7rem] leading-none md:text-[9rem]">
                                01
                            </span>
                        </div>
                    </div>

                    {/* Copy */}
                    <div className="lg:col-span-7">
                        <p data-about-statement className="rise text-3xl font-semibold leading-[1.18] tracking-tight text-text md:text-4xl lg:text-[2.6rem]">
                            I&rsquo;m Lemuel. I find what&rsquo;s slowing your team down, then build <span className="text-gold-text">software that gives them their time back.</span>
                        </p>
                        <p className="mt-8 max-w-2xl text-base leading-relaxed text-muted md:text-lg">
                            I lead the team behind systems used by offices at the University of the Immaculate Conception, and I&rsquo;m the lead developer of TUN-&#8288;AN, our startup at Marian TBI, a startup incubator. On your project, we agree on what gets built before I start. I work in small steps so you can give feedback early, then hand over clear documentation and walk your team through the software so they can use and maintain it.
                        </p>

                        <dl className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
                            {facts.map((f) => (
                                <div
                                    key={f.value}
                                    className={`relative bg-bg p-5 md:p-6 ${f.tone === 'purple' ? 'bg-linear-to-br from-purple/20 to-purple/5' : ''}`}
                                >
                                    {f.tone === 'purple' && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-purple-bright" />}
                                    <dt className={`font-display text-3xl uppercase leading-none md:text-4xl ${f.tone === 'purple' ? 'text-purple-text' : 'text-gold-text'}`}>
                                        {f.value}
                                    </dt>
                                    <dd className="mt-2 text-sm text-muted">{f.label}</dd>
                                </div>
                            ))}
                        </dl>

                        <Terminal className="mt-8" script={terminalScript} />
                    </div>
                </div>
            </div>
        </section>
    );
}
