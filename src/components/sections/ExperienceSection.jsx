'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import SectionHeader from '@/components/ui/SectionHeader';
import SeeMoreLink from '@/components/ui/SeeMoreLink';
import { gsap, ScrollTrigger, SplitText } from '@/lib/gsap';
import { experience } from '@/data/experience';

const entries = experience.filter((entry) => entry.showOnHome !== false);
const pad = (n) => String(n).padStart(2, '0');
const EASE_OUT = 'ease-[cubic-bezier(0.22,1,0.36,1)]';

export default function ExperienceSection() {
    const sectionRef = useRef(null);
    const listRef = useRef(null);
    // Index of the role currently crossing the reading line — drives the sticky counter + organisation readout.
    const [active, setActive] = useState(0);

    useLayoutEffect(() => {
        const section = sectionRef.current;
        const list = listRef.current;
        if (!section || !list) return;
        const items = Array.from(list.querySelectorAll('[data-entry]'));
        const rail = list.querySelector('[data-rail]');
        const tip = list.querySelector('[data-rail-tip]');
        let marks = [];
        // Where each node sits along the rail, as 0–1 of the list height.
        const measure = () => {
            const box = list.getBoundingClientRect();
            marks = items.map((li) => {
                const r = li.querySelector('[data-node]').getBoundingClientRect();
                return (r.top + r.height / 2 - box.top) / box.height;
            });
        };
        const light = (progress) => {
            items.forEach((li, i) => {
                const lit = progress >= marks[i] - 0.002 ? 'true' : 'false';
                if (li.dataset.lit !== lit) li.dataset.lit = lit;
            });
        };

        const mm = gsap.matchMedia();
        // `any` always matches: gsap skips the callback when no condition does (phones without reduced motion).
        mm.add({ any: 'all', desktop: '(min-width: 1024px)', reduce: '(prefers-reduced-motion: reduce)' }, ({ conditions }) => {
            // Active role = the one whose box spans the 55% reading line. Pure state (no motion), so it also runs
            // under reduced motion — the readout then swaps instantly (its transitions are motion-reduce:none).
            // Only the lg readout shows it.
            if (conditions.desktop) items.forEach((li, i) => {
                ScrollTrigger.create({
                    trigger: li,
                    start: 'top 55%',
                    end: 'bottom 55%',
                    onToggle: (self) => self.isActive && setActive(i),
                });
            });

            if (conditions.reduce) return; // final state: rail full, nodes lit via motion-reduce: classes, text in place.
            const { desktop } = conditions;
            measure();

            // Gold rail draws down the 60% line; its tip lights each node as it passes.
            gsap.timeline({
                defaults: { ease: 'none' },
                scrollTrigger: {
                    trigger: list,
                    start: 'top 60%',
                    end: 'bottom 60%',
                    scrub: 0.8,
                    invalidateOnRefresh: true, // the tip's travel is the list height
                    onRefresh: (self) => {
                        measure();
                        light(self.progress);
                    },
                    onUpdate: (self) => light(self.progress),
                },
            })
                .fromTo(rail, { scaleY: 0 }, { scaleY: 1 })
                .fromTo(tip, { y: 0 }, { y: () => list.offsetHeight }, 0);

            if (!desktop) return () => items.forEach((li) => delete li.dataset.lit); // phones and tablets: .rise

            // SCENE ENTER — the title grows in and the counter readout rises (section top 100% → 45%).
            gsap.timeline({ scrollTrigger: { trigger: section, start: 'top bottom', end: 'top 45%', scrub: 0.8 } })
                .fromTo(
                    section.querySelector('#experience-title'),
                    { scale: 0.82, opacity: 0, transformOrigin: '0% 50%' },
                    { scale: 1, opacity: 1, ease: 'power2.out', duration: 0.8 },
                    0.1,
                )
                .fromTo(section.querySelector('[data-readout]'), { y: 60, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', duration: 0.7 }, 0.3);

            // Each role: mono meta slides in, the title rises line by line out of a mask, details follow.
            const splits = items.map((li) => {
                const reveal = { trigger: li, start: 'top 92%', end: 'top 60%', scrub: 0.8 };
                gsap.timeline({ scrollTrigger: reveal })
                    .fromTo(li.querySelector('[data-meta]'), { x: -24, opacity: 0 }, { x: 0, opacity: 1, ease: 'power2.out', duration: 0.5 }, 0)
                    .fromTo(li.querySelectorAll('[data-fade]'), { y: 18, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', duration: 0.5, stagger: 0.12 }, 0.35);
                return SplitText.create(li.querySelector('[data-title]'), {
                    type: 'lines',
                    mask: 'lines',
                    autoSplit: true, // re-splits on resize / font load; the returned tween is rebuilt with it
                    onSplit: (self) =>
                        gsap.fromTo(self.lines, { yPercent: 110 }, { yPercent: 0, ease: 'power3.out', stagger: 0.1, scrollTrigger: { ...reveal, end: 'top 66%' } }),
                });
            });

            // SCENE EXIT — subtle opacity-only fade so lg:sticky stays intact.
            gsap.fromTo(
                section.querySelector('.container-x'),
                { opacity: 1 },
                {
                    opacity: 0.35,
                    ease: 'power1.in',
                    immediateRender: false,
                    scrollTrigger: { trigger: section, start: 'bottom 55%', end: 'bottom top', scrub: 0.8 },
                },
            );

            return () => {
                splits.forEach((s) => s.isSplit && s.revert());
                items.forEach((li) => delete li.dataset.lit);
            };
        });
        return () => mm.revert();
    }, []);

    return (
        <section ref={sectionRef} id="experience" aria-labelledby="experience-title" className="section overflow-x-clip">
            <div className="container-x grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
                {/* Sticky column: nothing above it (section, grid) is ever transformed. */}
                <div className="lg:sticky lg:top-20 lg:self-start">
                    <SectionHeader id="experience-title" number="05" eyebrow="Experience" title="Where I lead" />
                    <p className="-mt-6 max-w-md text-muted md:text-lg">
                        Leading development for a university and my startup, TUN-&#8288;AN — plus the student leadership that taught me to ship with a team.
                    </p>

                    {/* Rolling readout (lg only): big counter + the organisation of the role being read. Decorative — the list holds the content. */}
                    <div data-readout aria-hidden="true" className="mt-10 hidden lg:block">
                        <div className="flex items-end gap-3">
                            <span className="block h-[1em] overflow-hidden font-display text-[clamp(5.5rem,8vw,8rem)] leading-none">
                                <span
                                    className={`block transition-transform duration-700 ${EASE_OUT} motion-reduce:transition-none`}
                                    style={{ transform: `translateY(${-active}em)` }}
                                >
                                    {entries.map((entry, i) => (
                                        <span key={`${entry.role}-${entry.org}`} className="text-outline block h-[1em]">
                                            {pad(i + 1)}
                                        </span>
                                    ))}
                                </span>
                            </span>
                            <span className="mb-3 font-mono text-xs uppercase tracking-[0.28em] text-muted">/ {pad(entries.length)}</span>
                        </div>

                        {/* Organisation swap: every name shares one grid cell; the active one slides in, the rest wait above/below. */}
                        <div className="mt-5 grid">
                            {entries.map((entry, i) => (
                                <div
                                    key={`${entry.role}-${entry.org}`}
                                    className={`[grid-area:1/1] transition-[opacity,translate] duration-500 ${EASE_OUT} motion-reduce:transition-none ${
                                        i === active ? 'translate-y-0 opacity-100' : i < active ? '-translate-y-3 opacity-0' : 'translate-y-3 opacity-0'
                                    }`}
                                >
                                    <p className="font-mono text-[0.7rem] uppercase tracking-[0.24em] text-purple-text">
                                        {entry.date}
                                        {entry.kind && <span className={entry.kind === 'Work' ? 'text-gold-text' : ''}> · {entry.kind}</span>}
                                    </p>
                                    <p className="mt-2 text-lg font-medium leading-snug text-text">{entry.org}</p>
                                </div>
                            ))}
                        </div>

                        <div className="mt-5 flex gap-1.5">
                            {entries.map((entry, i) => (
                                <span
                                    key={`${entry.role}-${entry.org}`}
                                    className={`h-1 w-8 rounded-full transition-colors duration-500 motion-reduce:transition-none ${i <= active ? 'bg-gold' : 'bg-purple/25'}`}
                                />
                            ))}
                        </div>
                    </div>
                </div>

                <div ref={listRef} className="relative pl-6 md:pl-10">
                    <span aria-hidden="true" className="absolute inset-y-0 left-0 w-px bg-line" />
                    <span aria-hidden="true" data-rail className="max-lg:will-change-transform absolute inset-y-0 left-0 w-0.5 origin-top bg-gold" />
                    <span aria-hidden="true" data-rail-tip className="max-lg:will-change-transform absolute left-px top-0 z-10 motion-reduce:hidden">
                        <span className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold ring-4 ring-purple-bright/40" />
                    </span>

                    <ol className="divide-y divide-line">
                        {entries.map((entry, i) => (
                            <li key={`${entry.role}-${entry.org}`} data-entry className="group relative py-7 first:pt-0 md:py-10 last:pb-0">
                                <div className="relative">
                                    {/* Timeline node: hollow until the rail reaches it, then gold with a purple ring; swells on hover. */}
                                    <span
                                        aria-hidden="true"
                                        data-node
                                        className="absolute -left-6 top-1/2 h-3.5 w-3.5 -translate-x-[calc(50%-1px)] -translate-y-1/2 rounded-full border-2 border-muted/60 bg-bg ring-4 ring-bg transition-[background-color,border-color,box-shadow,scale] duration-300 group-hover:scale-125 group-data-[lit=true]:border-gold-text group-data-[lit=true]:bg-gold group-data-[lit=true]:ring-[color-mix(in_srgb,var(--purple-bright)_45%,var(--bg))] motion-reduce:border-gold-text motion-reduce:bg-gold motion-reduce:ring-[color-mix(in_srgb,var(--purple-bright)_45%,var(--bg))] md:-left-10"
                                    />
                                    <p
                                        data-meta
                                        className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs uppercase tracking-[0.06em] transition-[translate] duration-500 ${EASE_OUT} group-hover:translate-x-2 motion-reduce:group-hover:translate-x-0 sm:gap-x-3 sm:tracking-[0.2em]`}
                                    >
                                        <span className={`text-gold-text transition-colors duration-300 ${i === active ? '' : 'lg:text-muted'}`}>{pad(i + 1)}</span>
                                        <span aria-hidden="true" className="hidden h-px w-6 bg-line sm:block" />
                                        <span className="text-purple-text">{entry.date}</span>
                                        {entry.kind && <span className={`lg:text-[0.7rem] ${entry.kind === 'Work' ? 'text-gold-text' : 'text-muted'}`}>· {entry.kind}</span>}
                                    </p>
                                </div>

                                <div className={`transition-[translate] duration-500 ${EASE_OUT} group-hover:translate-x-2 motion-reduce:group-hover:translate-x-0`}>
                                    <h3 data-title className="rise mt-3 font-display md:mt-4 text-3xl uppercase leading-[0.98] tracking-tight text-text md:text-[2.75rem]">
                                        {entry.role}
                                    </h3>
                                    <span aria-hidden="true" className={`mt-4 hidden h-px w-16 origin-left scale-x-0 bg-gold transition-[scale] duration-500 ${EASE_OUT} group-hover:scale-x-100 md:block`} />
                                    <p data-fade className="rise mt-3 font-mono text-xs uppercase tracking-[0.1em] text-muted transition-colors duration-300 group-hover:text-purple-text md:tracking-[0.18em] lg:text-[0.72rem]">
                                        {entry.org}
                                    </p>
                                    {entry.points?.length > 0 && (
                                        <ul data-fade className="rise mt-4 max-w-xl space-y-2 md:mt-5 text-[0.95rem] leading-relaxed text-text/85">
                                            {entry.points.slice(0, 3).map((point) => (
                                                <li key={point} className="flex gap-3">
                                                    <span aria-hidden="true" className="mt-[0.6em] h-px w-3 shrink-0 bg-gold" />
                                                    <span>{point}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ol>

                    <SeeMoreLink href="/leadership" eyebrow="Every role, org & campus program" label="Full leadership timeline" className="mt-10 md:mt-14" />
                </div>
            </div>
        </section>
    );
}
