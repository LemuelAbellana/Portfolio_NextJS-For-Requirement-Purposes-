'use client';

import { useEffect, useRef } from 'react';
import { ImageOff, Maximize2 } from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';
import SeeMoreLink from '@/components/ui/SeeMoreLink';
import Lightbox, { useLightbox } from '@/components/ui/Lightbox';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { achievements } from '@/data/achievements';

const featured = achievements.slice(0, 7);

// Bento spans for the 7-item wall (lg: 4 columns x 3 rows, no holes).
const spans = ['row-span-2 md:col-span-2', '', '', '', '', 'lg:col-span-2', 'lg:col-span-2'];

/**
 * Image card used on the home wall and the gallery page. Opens the lightbox on click.
 * The scrim is built from the page tokens, so it reads as a dark fade in dark mode
 * and a warm paper fade in light mode, with theme text on top.
 */
export function TrophyCard({ item, onOpen, large = false, number, className = '' }) {
    return (
        <button
            type="button"
            onClick={onOpen}
            aria-label={`View ${item.title}`}
            aria-haspopup="dialog"
            className={`group relative block min-h-60 w-full overflow-hidden rounded-[1.25rem] border border-line bg-elev text-left transition duration-300 hover:-translate-y-0.5 hover:border-gold-text hover:shadow-[0_18px_40px_-22px_color-mix(in_srgb,var(--gold)_45%,transparent)] focus-visible:border-gold-text ${className}`}
        >
            {item.image ? (
                <img
                    src={item.image}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105 group-focus-visible:scale-105"
                />
            ) : (
                <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-muted/50">
                    <ImageOff className="h-10 w-10" />
                </span>
            )}
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-bg from-10% via-bg/75 via-45% to-bg/0" />
            {number && (
                <span aria-hidden="true" className="absolute left-4 top-4 rounded-full border border-line bg-bg/80 px-2.5 py-1 font-mono text-[0.65rem] tracking-[0.2em] text-text backdrop-blur">
                    {number}
                </span>
            )}
            <span
                aria-hidden="true"
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-line bg-bg/80 text-text opacity-0 backdrop-blur transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
            >
                <Maximize2 className="h-4 w-4" />
            </span>
            <span className="absolute inset-x-0 bottom-0 block p-5 md:p-6">
                {item.category && <span className="font-mono text-[0.68rem] uppercase tracking-[0.24em] text-gold-text">{item.category}</span>}
                <span className={`mt-2 block font-display uppercase leading-[0.95] tracking-tight text-text ${large ? 'text-4xl md:text-5xl' : 'text-2xl'}`}>{item.title}</span>
                {item.description && (
                    <span
                        className={`block text-sm leading-relaxed text-muted transition-all duration-500 ${
                            large ? 'mt-3 max-w-lg' : 'max-h-0 overflow-hidden opacity-0 group-hover:mt-3 group-hover:max-h-32 group-hover:opacity-100 group-focus-visible:mt-3 group-focus-visible:max-h-32 group-focus-visible:opacity-100'
                        }`}
                    >
                        {item.description}
                    </span>
                )}
            </span>
        </button>
    );
}

export default function AchievementsSection() {
    const wallRef = useRef(null);
    const { index, open, close, setIndex } = useLightbox();

    useEffect(() => {
        if (prefersReducedMotion() || !wallRef.current) return;
        const ctx = gsap.context(() => {
            gsap.from('[data-trophy]', {
                y: 50,
                opacity: 0,
                duration: 0.8,
                ease: 'power3.out',
                stagger: 0.08,
                scrollTrigger: { trigger: wallRef.current, start: 'top 80%', once: true },
            });
        }, wallRef);
        return () => ctx.revert();
    }, []);

    return (
        <section id="achievements" aria-labelledby="achievements-title" className="section">
            <div className="container-x">
                <SectionHeader
                    id="achievements-title"
                    number="05"
                    eyebrow="Recognition"
                    title="The trophy wall"
                    subtitle="Scholarships, championships and programs that sharpened how I build — and who I build with."
                />

                <ul ref={wallRef} className="grid auto-rows-[15rem] grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {featured.map((item, i) => (
                        <li key={item.title} data-trophy className={spans[i]}>
                            <TrophyCard item={item} onOpen={() => open(i)} large={i === 0} className="h-full" />
                        </li>
                    ))}
                </ul>

                <SeeMoreLink
                    href="/achievements-gallery"
                    eyebrow={`${achievements.length} awards, scholarships & programs`}
                    label="See all recognition"
                    className="mt-10"
                />
            </div>

            <Lightbox items={featured} index={index} onClose={close} onIndexChange={setIndex} />
        </section>
    );
}
