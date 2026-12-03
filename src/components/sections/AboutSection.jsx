'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { gsap, SplitText, prefersReducedMotion } from '@/lib/gsap';
import SectionHeader from '@/components/ui/SectionHeader';
import Terminal from '@/components/ui/Terminal';
import { profile } from '@/data/profile';
import { projects } from '@/data/projects';

const facts = [
    { value: '2+ yrs', label: 'Lead Software Engineer at UIC' },
    { value: String(projects.length), label: 'Projects across web, mobile & design' },
    { value: 'DOST-SEI', label: 'Scholar, 2023–2027' },
    { value: 'Remote', label: 'Friendly — based in Davao City' },
];

const terminalLines = [
    { key: 'role', value: profile.title },
    { key: 'stack', value: 'Next.js · Laravel · Flutter · n8n' },
    { key: 'leads', value: 'UIC dev team · MARIAN TBI startup' },
    { key: 'status', value: 'Taking on new projects' },
];

export default function AboutSection() {
    const rootRef = useRef(null);
    const [photoOk, setPhotoOk] = useState(true);

    useLayoutEffect(() => {
        if (prefersReducedMotion()) return;
        let split;
        const ctx = gsap.context(() => {
            // Photo: clip-path wipe up from the bottom, image settles from a slight zoom.
            gsap.timeline({ scrollTrigger: { trigger: '[data-about-frame]', start: 'top 80%', once: true } })
                .fromTo('[data-about-frame]', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power4.inOut' })
                .fromTo('[data-about-img]', { scale: 1.25 }, { scale: 1, duration: 1.6, ease: 'power3.out' }, 0)
                // Court lines behind the photo draw in once, slightly after the wipe starts.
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
                    {/* Photo */}
                    <div className="relative mx-auto w-full max-w-md lg:col-span-5 lg:mx-0 lg:max-w-none">
                        <div className="relative isolate lg:sticky lg:top-28">
                            {/* Court-line fragments peeking out behind the frame: centre circle (top right), three-point arc (bottom left). */}
                            <svg
                                aria-hidden="true"
                                focusable="false"
                                viewBox="0 0 400 500"
                                className="pointer-events-none absolute -inset-4 -z-10 h-[calc(100%+2rem)] w-[calc(100%+2rem)] overflow-visible md:-inset-8 md:h-[calc(100%+4rem)] md:w-[calc(100%+4rem)]"
                            >
                                <g fill="none" strokeWidth="1.5" strokeLinecap="round" className="stroke-gold-text/50">
                                    <path data-about-court d="M300 50H460" />
                                    <path data-about-court d="M380 -6A56 56 0 1 0 380 106A56 56 0 1 0 380 -6" />
                                    <path data-about-court d="M380 32A18 18 0 1 0 380 68A18 18 0 1 0 380 32" />
                                    <path data-about-court d="M-20 280V410A110 110 0 0 0 90 520H160" />
                                </g>
                            </svg>
                            <div data-about-frame className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] border border-gold/60 bg-elev">
                                {photoOk ? (
                                    <img
                                        data-about-img
                                        src="/assets/images/gomz.jpg"
                                        alt="Portrait of Lemuel G. Abellana"
                                        className="h-full w-full object-cover"
                                        loading="lazy"
                                        onError={() => setPhotoOk(false)}
                                    />
                                ) : (
                                    <div data-about-img className="grid h-full w-full place-items-center">
                                        <span className="text-outline font-display text-[8rem] leading-none">LGA</span>
                                    </div>
                                )}
                                <span className="absolute left-4 top-4 rounded-full bg-bg/80 px-3 py-1 font-mono text-[0.65rem] uppercase tracking-[0.22em] text-gold-text backdrop-blur">
                                    LGA · Davao City
                                </span>
                            </div>
                            <span aria-hidden="true" className="text-outline pointer-events-none absolute -bottom-8 -right-3 font-display text-[7rem] leading-none md:text-[9rem]">
                                01
                            </span>
                        </div>
                    </div>

                    {/* Copy */}
                    <div className="lg:col-span-7">
                        <p data-about-statement className="text-3xl font-semibold leading-[1.18] tracking-tight text-text md:text-4xl lg:text-[2.6rem]">
                            I&rsquo;m Lemuel — I lead development at UIC and a startup, turning messy processes into <span className="text-gold-text">software people actually like using.</span>
                        </p>
                        <p className="mt-8 max-w-2xl text-base leading-relaxed text-muted md:text-lg">
                            My team builds the systems university offices run on, and at MARIAN TBI I own our startup&rsquo;s product from architecture to deployment. Whether it&rsquo;s a web app, a mobile app or an AI chatbot, I keep scope clear, ship in small steps and hand over code your team can maintain.
                        </p>

                        <dl className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
                            {facts.map((f) => (
                                <div key={f.value} className="bg-bg p-5 md:p-6">
                                    <dt className="font-display text-3xl uppercase leading-none text-gold-text md:text-4xl">{f.value}</dt>
                                    <dd className="mt-2 text-sm text-muted">{f.label}</dd>
                                </div>
                            ))}
                        </dl>

                        <Terminal className="mt-8" command="whoami" lines={terminalLines} />
                    </div>
                </div>
            </div>
        </section>
    );
}
