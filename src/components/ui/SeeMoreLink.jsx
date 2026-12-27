import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/**
 * Full-width "see everything" band placed at the END of a home section, where the visitor
 * finishes browsing. On hover/focus the band fills gold; the arrow disc
 * inverts (dark disc, gold arrow) and turns to point the way.
 *   href    internal route
 *   eyebrow small mono line (e.g. "16 projects in the archive")
 *   label   big Anton call to action
 */
export default function SeeMoreLink({ href, eyebrow, label, className = '' }) {
    return (
        <Link
            href={href}
            className={`group flex items-center justify-between gap-6 rounded-2xl border border-line bg-elev px-5 py-5 transition duration-300 hover:-translate-y-0.5 hover:border-gold hover:bg-gold hover:text-on-gold focus-visible:border-gold focus-visible:bg-gold focus-visible:text-on-gold motion-reduce:hover:translate-y-0 md:px-10 md:py-8 ${className}`}
        >
            <span className="min-w-0">
                {eyebrow && (
                    <span className="block font-mono text-xs uppercase tracking-[0.16em] text-gold-text transition group-hover:text-on-gold group-focus-visible:text-on-gold sm:tracking-[0.24em]">
                        {eyebrow}
                    </span>
                )}
                <span className="mt-2 block font-display text-[clamp(1.75rem,4.5vw,3.25rem)] uppercase leading-none tracking-tight">{label}</span>
            </span>
            <span
                aria-hidden="true"
                className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gold text-on-gold ring-0 ring-on-gold/15 transition duration-300 group-hover:scale-105 group-hover:bg-on-gold group-hover:text-gold group-hover:ring-8 group-focus-visible:bg-on-gold group-focus-visible:text-gold group-focus-visible:ring-8 md:h-16 md:w-16"
            >
                <ArrowRight className="h-5 w-5 transition duration-300 group-hover:-rotate-45 md:h-6 md:w-6" />
            </span>
        </Link>
    );
}
