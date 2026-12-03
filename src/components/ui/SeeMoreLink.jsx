import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/**
 * Full-width "see everything" band placed at the END of a home section, where the visitor
 * finishes browsing. Fills gold on hover/focus.
 *   href    internal route
 *   eyebrow small mono line (e.g. "16 projects in the archive")
 *   label   big Anton call to action
 */
export default function SeeMoreLink({ href, eyebrow, label, className = '' }) {
    return (
        <Link
            href={href}
            className={`group flex items-center justify-between gap-6 rounded-2xl border border-line bg-elev px-6 py-6 transition duration-300 hover:border-gold hover:bg-gold hover:text-on-gold focus-visible:border-gold focus-visible:bg-gold focus-visible:text-on-gold md:px-10 md:py-8 ${className}`}
        >
            <span className="min-w-0">
                {eyebrow && (
                    <span className="block font-mono text-[0.7rem] uppercase tracking-[0.24em] text-gold-text transition group-hover:text-on-gold group-focus-visible:text-on-gold sm:text-xs">
                        {eyebrow}
                    </span>
                )}
                <span className="mt-2 block font-display text-[clamp(1.75rem,4.5vw,3.25rem)] uppercase leading-none tracking-tight">{label}</span>
            </span>
            <span
                aria-hidden="true"
                className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gold text-on-gold transition duration-300 group-hover:bg-on-gold group-hover:text-gold group-focus-visible:bg-on-gold group-focus-visible:text-gold md:h-16 md:w-16"
            >
                <ArrowRight className="h-5 w-5 transition duration-300 group-hover:-rotate-45 md:h-6 md:w-6" />
            </span>
        </Link>
    );
}
