'use client';

import RevealText from '@/components/ui/RevealText';

/**
 * Section heading used across the site.
 *
 *   ┌ 02 ┐  (huge outlined gold jersey numeral)
 *   ┃ SERVICES ───────  (purple tick + gold mono eyebrow + purple rule fading out)
 *   HOW I CAN HELP      (Anton display title, word-by-word reveal)
 *   Short subtitle…
 *
 * Props: number ('02'), eyebrow ('Services'), title, subtitle, align ('left' | 'center'), action (node shown at right).
 */
export default function SectionHeader({ number, eyebrow, title, subtitle, align = 'left', action = null, id }) {
    const center = align === 'center';
    return (
        <header className={`relative mb-12 md:mb-16 ${center ? 'text-center' : ''}`}>
            <div className={`flex items-end gap-6 ${center ? 'justify-center' : 'justify-between'}`}>
                <div className={center ? 'flex flex-col items-center' : ''}>
                    <div className={`flex items-center gap-4 ${center ? 'justify-center' : ''}`}>
                        {number && (
                            <span aria-hidden="true" className="text-outline font-display text-5xl leading-none md:text-6xl">
                                {number}
                            </span>
                        )}
                        {eyebrow && (
                            <span className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] text-gold-text">
                                <span aria-hidden="true" className="h-3.5 w-[3px] rounded-full bg-purple-bright" />
                                {eyebrow}
                                <span aria-hidden="true" className="hidden h-[2px] w-20 rounded-full bg-linear-to-r from-purple-bright to-transparent sm:block" />
                            </span>
                        )}
                    </div>
                    <RevealText
                        as="h2"
                        id={id}
                        text={title}
                        className="mt-4 font-display text-[clamp(2.75rem,7vw,5.5rem)] uppercase leading-[0.92] tracking-tight text-text"
                    />
                </div>
                {action && <div className="hidden shrink-0 md:block">{action}</div>}
            </div>
            {subtitle && <p className={`mt-5 max-w-2xl text-base text-muted md:text-lg ${center ? 'mx-auto' : ''}`}>{subtitle}</p>}
            {action && <div className="mt-6 md:hidden">{action}</div>}
        </header>
    );
}
