'use client';

import { useRef } from 'react';

export default function SectionTitle({ number = '00', title = '', subtitle = '', useSans = false, showNumber = true }) {
    const localNumber = number;
    const rootRef = useRef(null);

    return (
        <div className="relative mb-12 text-center" ref={rootRef}>
            {showNumber && (
                <span className="font-display absolute -top-10 left-1/2 -translate-x-1/2 text-8xl text-white/5">{localNumber}</span>
            )}
            <h2 className={`relative text-4xl md:text-5xl text-[var(--color-text)] ${useSans ? 'font-sans font-bold tracking-[-0.02em]' : 'font-display'}`}>{title}</h2>
            {subtitle && (
                <p className={`mt-4 mx-auto max-w-2xl text-[var(--color-muted)] ${useSans ? 'font-sans' : ''}`}>{subtitle}</p>
            )}
        </div>
    );
}
