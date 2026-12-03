'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Button from '@/components/ui/Button';
import Tag from '@/components/ui/Tag';
import { gsap, ScrollTrigger, prefersReducedMotion } from '@/lib/gsap';
import { navLinks } from '@/data/site';
import { experience } from '@/data/experience';

const pad = (n) => String(n).padStart(2, '0');
// Filter chips come from the `kind` values in the data ('Work', 'Leadership').
const kinds = ['All', ...new Set(experience.map((e) => e.kind).filter(Boolean))];
const countFor = (kind) => (kind === 'All' ? experience.length : experience.filter((e) => e.kind === kind).length);
const chipLabel = { All: 'All roles', Work: 'Engineering', Leadership: 'Leadership' };

export default function LeadershipView({ profile }) {
    const [filter, setFilter] = useState('All');
    const listRef = useRef(null);
    const headRef = useRef(null);
    const entries = filter === 'All' ? experience : experience.filter((e) => e.kind === filter);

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
                gsap.from(el, { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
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
                            <Button href="/#experience" variant="ghost">
                                <ArrowLeft aria-hidden="true" /> Back to home
                            </Button>
                        </div>
                        <p data-head className="mt-8 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] text-gold-text">
                            Experience &amp; Leadership
                            <span aria-hidden="true" className="trim-thin w-16" />
                        </p>
                        <div data-head className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-2">
                            <h1 className="font-display text-[clamp(3.25rem,10vw,8.5rem)] uppercase leading-[0.88] tracking-tight text-text">
                                The full <span className="text-gold-text">timeline</span>
                            </h1>
                            <span aria-hidden="true" className="text-outline pb-[0.08em] font-display text-[clamp(3rem,8vw,7rem)] leading-[0.88]">
                                {pad(experience.length)}
                            </span>
                        </div>
                        <p data-head className="mt-6 max-w-2xl text-muted md:text-lg">
                            Every team I&apos;ve led or built with — from university systems and a startup to student organizations and community workshops.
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
                                            className={`inline-flex min-h-11 items-center gap-2.5 rounded-full border px-5 text-sm font-semibold transition ${
                                                on ? 'border-gold bg-gold text-on-gold' : 'border-line bg-surface text-text hover:border-gold hover:text-gold-text'
                                            }`}
                                        >
                                            {chipLabel[kind] ?? kind}
                                            <span
                                                className={`grid min-w-6 place-items-center rounded-full px-1.5 py-0.5 font-mono text-[0.65rem] leading-none ${
                                                    on ? 'bg-on-gold/15' : 'bg-elev text-muted'
                                                }`}
                                            >
                                                {countFor(kind)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                            <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted" aria-live="polite">
                                Showing <span className="text-text">{pad(entries.length)}</span> / {pad(experience.length)}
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
                                    className="grid gap-6 py-12 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-12"
                                >
                                    <div className="flex items-start gap-4 md:flex-col md:gap-5">
                                        <span aria-hidden="true" className="text-outline font-display text-6xl leading-none md:text-8xl">
                                            {String(i + 1).padStart(2, '0')}
                                        </span>
                                        <div>
                                            {entry.short && <p className="font-display text-3xl uppercase leading-none tracking-tight text-gold-text md:text-4xl">{entry.short}</p>}
                                            {/* Logos are artwork made for white; keep a fixed light plate in both themes. */}
                                            {entry.logo && (
                                                <img src={entry.logo} alt="" loading="lazy" className="mt-4 h-14 w-14 rounded-xl border border-line bg-[#fbfaf7] object-contain p-1.5 shadow-sm" />
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex flex-wrap items-center gap-3">
                                            <span className="font-mono text-xs uppercase tracking-[0.2em] text-gold-text">{entry.date}</span>
                                            {entry.kind && <Tag tone={entry.kind === 'Work' ? 'gold' : 'default'}>{entry.kind}</Tag>}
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

                    <div className="card mt-20 flex flex-col items-start justify-between gap-6 overflow-hidden p-8 md:flex-row md:items-center md:p-10">
                        <div aria-hidden="true" className="trim absolute inset-x-0 top-0" />
                        <p className="font-display text-3xl uppercase leading-[0.95] tracking-tight text-text md:text-4xl">
                            Need someone to lead <span className="text-gold-text">your build?</span>
                        </p>
                        <Button href="/#contact" size="lg">
                            Start a project <ArrowRight aria-hidden="true" />
                        </Button>
                    </div>
                </div>
            </main>

            <Footer links={navLinks} profile={profile} />
        </>
    );
}
