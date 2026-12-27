'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Button from '@/components/ui/Button';
import BackLink from '@/components/ui/BackLink';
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
                            <BackLink href="/#achievements" section="Recognition" />
                        </div>
                        <p data-head className="mt-8 font-mono text-xs uppercase tracking-[0.28em] text-gold-text">
                            Recognition
                        </p>
                        <div data-head className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-2">
                            <h1 className="font-display text-[clamp(3.25rem,10vw,8.5rem)] max-sm:text-[12.5vw] uppercase leading-[0.88] tracking-tight text-text">
                                The <span className="text-gold-text">trophy room</span>
                                <sup aria-hidden="true" className="text-outline top-0 ml-2 align-top text-[0.32em] leading-none md:hidden">{pad(achievements.length)}</sup>
                            </h1>
                            <span aria-hidden="true" className="text-outline hidden pb-[0.08em] font-display text-[clamp(3rem,8vw,7rem)] leading-[0.88] md:block">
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
                                        className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 sm:gap-2.5 sm:px-5 text-sm font-semibold transition ${
                                            on ? 'border-gold bg-gold text-on-gold' : 'border-line bg-surface text-text hover:border-purple-bright hover:text-purple-text'
                                        }`}
                                    >
                                        {cat}
                                        <span className={`font-mono text-xs leading-none lg:text-[0.7rem] ${on ? 'text-on-gold/70' : 'text-purple-text'}`}>{countFor(cat)}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted lg:text-[0.7rem]" aria-live="polite">
                            Showing <span className="text-text">{pad(items.length)}</span> / {pad(achievements.length)}
                        </p>
                    </div>

                    <ul ref={gridRef} className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:mt-8 lg:auto-rows-[19rem] lg:gap-4">
                        {items.map((item, i) => (
                            <li key={item.title} data-card>
                                <TrophyCard item={item} number={pad(i + 1)} onOpen={() => open(i)} captionBelow className="h-full" />
                            </li>
                        ))}
                    </ul>

                    <section aria-labelledby="achievements-cta" className="mt-20 rounded-2xl border border-line bg-elev px-6 py-10 transition-colors duration-300 hover:border-text/20 sm:px-10 md:py-14">
                        <div className="flex flex-col items-start gap-8 md:flex-row md:items-end md:justify-between md:gap-12">
                            <div className="max-w-2xl">
                                <p className="font-mono text-xs uppercase tracking-[0.28em] text-muted lg:text-[0.7rem]">Next step</p>
                                <h2 id="achievements-cta" className="mt-4 font-display text-[clamp(2.25rem,5vw,3.75rem)] uppercase leading-[0.95] tracking-tight text-text">
                                    Want this energy <span className="text-gold-text">on your team?</span>
                                </h2>
                                <p className="mt-4 max-w-md text-muted">Tell me what you&rsquo;re building — I usually reply within 1–2 days.</p>
                            </div>
                            <Button href="/#contact" size="lg" className="shrink-0">
                                Get in touch <ArrowRight aria-hidden="true" />
                            </Button>
                        </div>
                    </section>
                </div>
            </main>

            <Footer links={navLinks} profile={profile} />
            <Lightbox items={items} index={index} onClose={close} onIndexChange={setIndex} />
        </>
    );
}
