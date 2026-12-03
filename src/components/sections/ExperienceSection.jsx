'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import SectionHeader from '@/components/ui/SectionHeader';
import SeeMoreLink from '@/components/ui/SeeMoreLink';
import Tag from '@/components/ui/Tag';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { experience } from '@/data/experience';

const entries = experience.filter((entry) => entry.showOnHome !== false);
const pad = (n) => String(n).padStart(2, '0');

export default function ExperienceSection() {
    const listRef = useRef(null);
    // How many timeline nodes the gold rail has reached (drives the shot-clock readout).
    const [lit, setLit] = useState(0);

    useLayoutEffect(() => {
        const list = listRef.current;
        if (!list) return;
        if (prefersReducedMotion()) {
            setLit(entries.length); // final state: rail full, every node lit (nodes use motion-reduce: classes)
            return;
        }
        const items = Array.from(list.querySelectorAll('[data-entry]'));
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
            let count = 0;
            items.forEach((li, i) => {
                const on = progress >= marks[i] - 0.002;
                li.dataset.lit = on ? 'true' : 'false';
                if (on) count++;
            });
            setLit(count);
        };
        measure();

        const ctx = gsap.context(() => {
            // Gold rail draws as you scroll; its tip lights each node as it passes.
            gsap.timeline({
                defaults: { ease: 'none' },
                scrollTrigger: {
                    trigger: list,
                    start: 'top 70%',
                    end: 'bottom 60%',
                    scrub: true,
                    onRefresh: (self) => {
                        measure();
                        light(self.progress);
                    },
                    onUpdate: (self) => light(self.progress),
                },
            })
                .fromTo('[data-rail]', { scaleY: 0 }, { scaleY: 1 })
                .fromTo('[data-rail-tip]', { top: '0%' }, { top: '100%' }, 0);

            // Each role slides in once.
            items.forEach((el) => {
                gsap.from(el, { x: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
            });
        }, list);
        return () => {
            ctx.revert();
            items.forEach((li) => delete li.dataset.lit);
        };
    }, []);

    return (
        <section id="experience" aria-labelledby="experience-title" className="section">
            <div className="container-x grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
                <div className="lg:sticky lg:top-28 lg:self-start">
                    <SectionHeader id="experience-title" number="04" eyebrow="Experience" title="Where I lead" />
                    <p className="-mt-6 max-w-md text-muted md:text-lg">
                        Leading development for a university and a startup — plus the student leadership that taught me to ship with a team.
                    </p>
                    {/* Shot-clock style readout: fills as the rail lights each role. */}
                    <div aria-hidden="true" className="mt-12 hidden lg:block">
                        <p className="font-mono text-xs uppercase tracking-[0.28em] text-muted">
                            <span className="text-gold-text">{pad(lit)}</span> / {pad(entries.length)} roles
                        </p>
                        <div className="mt-3 flex gap-1.5">
                            {entries.map((entry, i) => (
                                <span key={`${entry.role}-${entry.org}`} className={`h-1.5 w-8 rounded-full transition-colors duration-300 ${i < lit ? 'bg-gold' : 'bg-line'}`} />
                            ))}
                        </div>
                    </div>
                    <span aria-hidden="true" className="text-outline pointer-events-none mt-6 hidden select-none font-display text-[11rem] leading-none opacity-40 lg:block">
                        04
                    </span>
                </div>

                <div ref={listRef} className="relative pl-6 md:pl-10">
                    <span aria-hidden="true" className="absolute inset-y-0 left-0 w-px bg-line" />
                    <span aria-hidden="true" data-rail className="absolute inset-y-0 left-0 w-0.5 origin-top bg-gold" />
                    <span
                        aria-hidden="true"
                        data-rail-tip
                        className="absolute left-px top-0 z-10 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold ring-4 ring-gold/25 motion-reduce:hidden"
                    />

                    <ol className="divide-y divide-line">
                        {entries.map((entry) => (
                            <li key={`${entry.role}-${entry.org}`} data-entry className="group py-8 first:pt-0 last:pb-0">
                                <div className="relative flex flex-wrap items-center gap-3">
                                    {/* Timeline node on the rail: hollow until the rail reaches it, then filled gold. */}
                                    <span
                                        aria-hidden="true"
                                        data-node
                                        className="absolute -left-6 top-1/2 h-3.5 w-3.5 -translate-x-[calc(50%-1px)] -translate-y-1/2 rounded-full border-2 border-muted/60 bg-bg ring-4 ring-bg transition duration-300 group-data-[lit=true]:scale-125 group-data-[lit=true]:border-gold-text group-data-[lit=true]:bg-gold motion-reduce:border-gold-text motion-reduce:bg-gold md:-left-10"
                                    />
                                    <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted transition-colors duration-300 group-data-[lit=true]:text-gold-text motion-reduce:text-gold-text">
                                        {entry.date}
                                    </span>
                                    {entry.kind && <Tag tone={entry.kind === 'Work' ? 'gold' : 'default'}>{entry.kind}</Tag>}
                                </div>
                                <h3 className="mt-3 font-display text-3xl uppercase leading-[0.95] tracking-tight text-text md:text-4xl">{entry.role}</h3>
                                <p className="mt-2 text-sm font-medium text-muted">{entry.org}</p>
                                {entry.points?.length > 0 && (
                                    <ul className="mt-4 space-y-2 text-[0.95rem] leading-relaxed text-text/85">
                                        {entry.points.slice(0, 3).map((point) => (
                                            <li key={point} className="flex gap-3">
                                                <span aria-hidden="true" className="mt-[0.6em] h-px w-3 shrink-0 bg-gold" />
                                                <span>{point}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </li>
                        ))}
                    </ol>

                    <SeeMoreLink href="/leadership" eyebrow="Every role, org & campus program" label="Full leadership timeline" className="mt-12" />
                </div>
            </div>
        </section>
    );
}
