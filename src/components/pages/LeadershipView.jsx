'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Button from '@/components/ui/Button';
import BackLink from '@/components/ui/BackLink';
import { gsap, ScrollTrigger, prefersReducedMotion } from '@/lib/gsap';
import { navLinks } from '@/data/site';
import { experience } from '@/data/experience';

const pad = (n) => String(n).padStart(2, '0');
// Entries flagged `showOnLeadership: false` stay in the data but are left off this page.
const roles = experience.filter((e) => e.showOnLeadership !== false);
// Filter chips come from the `kind` values in the data ('Work', 'Leadership').
const kinds = ['All', ...new Set(roles.map((e) => e.kind).filter(Boolean))];
const countFor = (kind) => (kind === 'All' ? roles.length : roles.filter((e) => e.kind === kind).length);
const chipLabel = { All: 'All roles', Work: 'Engineering', Leadership: 'Leadership' };

export default function LeadershipView({ profile }) {
    const [filter, setFilter] = useState('All');
    const listRef = useRef(null);
    const headRef = useRef(null);
    const entries = filter === 'All' ? roles : roles.filter((e) => e.kind === filter);

    // Header settles in once on load.
    useEffect(() => {
        if (prefersReducedMotion() || !headRef.current) return;
        const ctx = gsap.context(() => {
            gsap.from('[data-head]', { y: 30, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08 });
        }, headRef);
        return () => ctx.revert();
    }, []);

    // Rail draws with scroll; entries rise in. Rebuilt when the filter changes the list height.
    useEffect(() => {
        if (prefersReducedMotion() || !listRef.current) return;
        const ctx = gsap.context(() => {
            gsap.fromTo(
                '[data-rail]',
                { scaleY: 0 },
                { scaleY: 1, ease: 'none', scrollTrigger: { trigger: listRef.current, start: 'top 70%', end: 'bottom 70%', scrub: true } }
            );
            gsap.utils.toArray('[data-entry]').forEach((el) => {
                gsap.from(el, { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 95%', once: true } });
            });
        }, listRef);
        ScrollTrigger.refresh();
        return () => ctx.revert();
    }, [filter]);

    return (
        <>
            <Navbar links={navLinks} />

            <main id="main-content" className="relative pb-24 pt-28 md:pt-36">
                <div className="container-x">
                    <header ref={headRef} className="border-b border-line pb-12">
                        <div data-head>
                            <BackLink href="/#experience" section="Leadership" />
                        </div>
                        <p data-head className="mt-8 font-mono text-xs uppercase tracking-[0.28em] text-gold-text">
                            Experience &amp; Leadership
                        </p>
                        <div data-head className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-2">
                            <h1 className="font-display text-[clamp(3.25rem,10vw,8.5rem)] max-sm:text-[12.5vw] uppercase leading-[0.88] tracking-tight text-text">
                                The full <span className="text-gold-text">timeline</span>
                                <sup aria-hidden="true" className="text-outline top-0 ml-2 align-top text-[0.32em] leading-none md:hidden">{pad(roles.length)}</sup>
                            </h1>
                            <span aria-hidden="true" className="text-outline hidden pb-[0.08em] font-display text-[clamp(3rem,8vw,7rem)] leading-[0.88] md:block">
                                {pad(roles.length)}
                            </span>
                        </div>
                        <p data-head className="mt-6 max-w-2xl text-muted md:text-lg">
                            Every team I&apos;ve led or built with — from university systems and my startup, TUN-&#8288;AN, to student organizations and community workshops.
                        </p>
                    </header>

                    {kinds.length > 2 && (
                        <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div role="group" aria-label="Filter roles by type" className="flex flex-wrap gap-2">
                                {kinds.map((kind) => {
                                    const on = filter === kind;
                                    return (
                                        <button
                                            key={kind}
                                            type="button"
                                            aria-pressed={on}
                                            onClick={() => setFilter(kind)}
                                            className={`inline-flex min-h-11 items-center gap-2.5 rounded-full border px-4 sm:px-5 text-sm font-semibold transition ${
                                                on ? 'border-gold bg-gold text-on-gold' : 'border-line bg-surface text-text hover:border-purple-bright hover:text-purple-text'
                                            }`}
                                        >
                                            {chipLabel[kind] ?? kind}
                                            <span
                                                className={`grid min-w-6 place-items-center rounded-full max-sm:hidden px-1.5 py-0.5 font-mono text-xs leading-none lg:text-[0.65rem] ${
                                                    on ? 'bg-on-gold/15' : 'bg-purple/20 text-purple-text'
                                                }`}
                                            >
                                                {countFor(kind)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                            <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted lg:text-[0.7rem]" aria-live="polite">
                                Showing <span className="text-text">{pad(entries.length)}</span> / {pad(roles.length)}
                            </p>
                        </div>
                    )}

                    <div ref={listRef} className="relative mt-12 pl-6 md:pl-10">
                        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-px bg-line" />
                        <span aria-hidden="true" data-rail className="absolute inset-y-0 left-0 w-0.5 origin-top bg-gold" />

                        <ol className="divide-y divide-line">
                            {entries.map((entry, i) => (
                                <li
                                    key={`${entry.role}-${entry.org}`}
                                    data-entry
                                    className="group relative grid gap-6 py-12 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-12"
                                >
                                    {/* Purple node where each role meets the gold rail. */}
                                    <span
                                        aria-hidden="true"
                                        className="absolute -left-6 top-[3.35rem] h-3.5 w-3.5 -translate-x-[calc(50%-1px)] rounded-full border-2 border-purple-bright bg-bg ring-4 ring-bg group-first:top-1.5 md:-left-10"
                                    />
                                    <div className="flex items-start gap-4 md:flex-col md:gap-5">
                                        <span aria-hidden="true" className="text-outline shrink-0 font-display text-5xl leading-none md:text-6xl">
                                            {String(i + 1).padStart(2, '0')}
                                        </span>
                                        <div className="flex min-w-0 flex-1 items-start justify-between gap-4 md:block">
                                            {/* Same size as the number so the pair reads as one label; on phones a long name takes two half-height lines. */}
                                            {entry.short && (
                                                <p
                                                    className={`min-w-0 text-balance break-words font-display uppercase tracking-tight text-gold-text md:leading-[0.95] ${
                                                        entry.short.length > 14 ? 'text-2xl leading-none md:text-4xl lg:text-6xl' : 'text-5xl leading-[0.95] md:text-6xl'
                                                    }`}
                                                >
                                                    {entry.short}
                                                </p>
                                            )}
                                            {/* Logos are artwork made for white; keep a fixed light plate in both themes. */}
                                            {entry.logo && (
                                                <Image src={entry.logo} alt="" width={56} height={56} className="h-12 w-12 shrink-0 rounded-xl border border-line bg-[#fbfaf7] object-contain p-1.5 shadow-sm md:mt-4 md:h-14 md:w-14" />
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex flex-wrap items-center gap-3">
                                            <span className="font-mono text-xs uppercase tracking-[0.1em] text-purple-text lg:tracking-[0.2em]">{entry.date}</span>
                                            {entry.kind && <span className={`font-mono text-xs uppercase tracking-[0.1em] lg:text-[0.7rem] lg:tracking-[0.2em] ${entry.kind === 'Work' ? 'text-gold-text' : 'text-purple-text'}`}>· {entry.kind}</span>}
                                        </div>
                                        <h2 className="mt-3 font-display text-4xl uppercase leading-[0.95] tracking-tight text-text md:text-5xl">{entry.role}</h2>
                                        <p className="mt-2 font-medium text-muted">{entry.org}</p>
                                        {entry.points?.length > 0 && (
                                            <ul className="mt-6 space-y-3 leading-relaxed text-text/85">
                                                {entry.points.map((point) => (
                                                    <li key={point} className="flex gap-3">
                                                        <span aria-hidden="true" className="mt-[0.7em] h-px w-4 shrink-0 bg-gold" />
                                                        <span>{point}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </div>

                    <section aria-labelledby="leadership-cta" className="mt-20 rounded-2xl border border-line bg-elev px-6 py-10 transition-colors duration-300 hover:border-text/20 sm:px-10 md:py-14">
                        <div className="flex flex-col items-start gap-8 md:flex-row md:items-end md:justify-between md:gap-12">
                            <div className="max-w-2xl">
                                <p className="font-mono text-xs uppercase tracking-[0.28em] text-muted lg:text-[0.7rem]">Next step</p>
                                <h2 id="leadership-cta" className="mt-4 font-display text-[clamp(2.25rem,5vw,3.75rem)] uppercase leading-[0.95] tracking-tight text-text">
                                    Need someone to lead <span className="text-gold-text">your build?</span>
                                </h2>
                                <p className="mt-4 max-w-md text-muted">Tell me what you&rsquo;re building — I usually reply within 1–2 days.</p>
                            </div>
                            <Button href="/#contact" size="lg" className="shrink-0">
                                Start a project <ArrowRight aria-hidden="true" />
                            </Button>
                        </div>
                    </section>
                </div>
            </main>

            <Footer links={navLinks} profile={profile} />
        </>
    );
}
