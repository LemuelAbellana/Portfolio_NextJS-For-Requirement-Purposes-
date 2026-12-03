'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Button from '@/components/ui/Button';
import Lightbox, { useLightbox } from '@/components/ui/Lightbox';
import { TrophyCard } from '@/components/sections/AchievementsSection';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { navLinks } from '@/data/site';
import { achievementCategories, achievements } from '@/data/achievements';

const pad = (n) => String(n).padStart(2, '0');
const countFor = (cat) => (cat === 'All' ? achievements.length : achievements.filter((a) => a.category === cat).length);
// Only show chips for categories that actually have entries.
const categories = achievementCategories.filter((cat) => countFor(cat) > 0);

export default function AchievementsGalleryView({ profile }) {
    const [filter, setFilter] = useState('All');
    const { index, open, close, setIndex } = useLightbox();
    const gridRef = useRef(null);
    const headRef = useRef(null);
    const items = filter === 'All' ? achievements : achievements.filter((a) => a.category === filter);

    // Header settles in once on load.
    useEffect(() => {
        if (prefersReducedMotion() || !headRef.current) return;
        const ctx = gsap.context(() => {
            gsap.from('[data-head]', { y: 30, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08 });
        }, headRef);
        return () => ctx.revert();
    }, []);

    // Cards fade up whenever the visible set changes (initial load + filter click).
    useEffect(() => {
        if (prefersReducedMotion() || !gridRef.current) return;
        const ctx = gsap.context(() => {
            gsap.from('[data-card]', { y: 30, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.05 });
        }, gridRef);
        return () => ctx.revert();
    }, [filter]);

    return (
        <>
            <Navbar links={navLinks} />

            <main id="main-content" className="relative pb-24 pt-28 md:pt-36">
                <div className="container-x">
                    <header ref={headRef} className="border-b border-line pb-12">
                        <div data-head>
                            <Button href="/#achievements" variant="ghost">
                                <ArrowLeft aria-hidden="true" /> Back to home
                            </Button>
                        </div>
                        <p data-head className="mt-8 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] text-gold-text">
                            Recognition
                            <span aria-hidden="true" className="trim-thin w-16" />
                        </p>
                        <div data-head className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-2">
                            <h1 className="font-display text-[clamp(3.25rem,10vw,8.5rem)] uppercase leading-[0.88] tracking-tight text-text">
                                The <span className="text-gold-text">trophy room</span>
                            </h1>
                            <span aria-hidden="true" className="text-outline pb-[0.08em] font-display text-[clamp(3rem,8vw,7rem)] leading-[0.88]">
                                {pad(achievements.length)}
                            </span>
                        </div>
                        <p data-head className="mt-6 max-w-2xl text-muted md:text-lg">
                            Scholarships, championships, trainings, organizations and events — {achievements.length} milestones and counting.
                        </p>
                    </header>

                    <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div role="group" aria-label="Filter recognition by category" className="flex flex-wrap gap-2">
                            {categories.map((cat) => {
                                const on = filter === cat;
                                return (
                                    <button
                                        key={cat}
                                        type="button"
                                        aria-pressed={on}
                                        onClick={() => setFilter(cat)}
                                        className={`inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-full border px-5 text-sm font-semibold transition ${
                                            on ? 'border-gold bg-gold text-on-gold' : 'border-line bg-surface text-text hover:border-gold hover:text-gold-text'
                                        }`}
                                    >
                                        {cat}
                                        <span
                                            className={`grid min-w-6 place-items-center rounded-full px-1.5 py-0.5 font-mono text-[0.65rem] leading-none ${
                                                on ? 'bg-on-gold/15' : 'bg-elev text-muted'
                                            }`}
                                        >
                                            {countFor(cat)}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted" aria-live="polite">
                            Showing <span className="text-text">{pad(items.length)}</span> / {pad(achievements.length)}
                        </p>
                    </div>

                    <ul ref={gridRef} className="mt-8 grid auto-rows-[19rem] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((item, i) => (
                            <li key={item.title} data-card>
                                <TrophyCard item={item} number={pad(i + 1)} onOpen={() => open(i)} className="h-full" />
                            </li>
                        ))}
                    </ul>

                    <div className="card mt-20 flex flex-col items-start justify-between gap-6 overflow-hidden p-8 md:flex-row md:items-center md:p-10">
                        <div aria-hidden="true" className="trim absolute inset-x-0 top-0" />
                        <p className="font-display text-3xl uppercase leading-[0.95] tracking-tight text-text md:text-4xl">
                            Want this energy <span className="text-gold-text">on your team?</span>
                        </p>
                        <Button href="/#contact" size="lg">
                            Get in touch <ArrowRight aria-hidden="true" />
                        </Button>
                    </div>
                </div>
            </main>

            <Footer links={navLinks} profile={profile} />
            <Lightbox items={items} index={index} onClose={close} onIndexChange={setIndex} />
        </>
    );
}
