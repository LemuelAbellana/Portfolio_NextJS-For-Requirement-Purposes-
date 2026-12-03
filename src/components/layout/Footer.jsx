'use client';

import { useLayoutEffect, useRef } from 'react';
import { ArrowUp } from 'lucide-react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';

const STATEMENT = 'Let’s build something great.';

// Brand glyphs (inline so we don't depend on icon-pack brand exports).
const icons = {
    GitHub: 'M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.9.6-3.5-1.2-3.5-1.2-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.6 1 1.6 1 .9 1.5 2.4 1.1 3 .8.1-.7.4-1.1.6-1.4-2.3-.3-4.7-1.1-4.7-5a3.9 3.9 0 0 1 1-2.7c-.1-.2-.4-1.3.1-2.7 0 0 .9-.3 2.8 1a9.8 9.8 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.5.1 2.7a3.9 3.9 0 0 1 1 2.7c0 3.9-2.4 4.7-4.7 5 .4.3.7 1 .7 2v3c0 .3.2.6.7.5A10 10 0 0 0 12 2z',
    LinkedIn:
        'M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6h.1c.5-.9 1.6-1.9 3.3-1.9 3.6 0 4.3 2.4 4.3 5.4v6.4zM5.3 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2zM7.1 20.5H3.5V9h3.6v11.5zM22 0H2C.9 0 0 .9 0 2v20c0 1.1.9 2 2 2h20c1.1 0 2-.9 2-2V2c0-1.1-.9-2-2-2z',
    Facebook: 'M22 12a10 10 0 1 0-11.6 9.9v-7h-2.1V12h2.1V9.8c0-2.1 1.3-3.3 3.2-3.3.9 0 1.9.2 1.9.2v2h-1.1c-1 0-1.4.6-1.4 1.3V12h2.4l-.4 2.9h-2V22A10 10 0 0 0 22 12z',
    Instagram:
        'M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm0 1.9A3.9 3.9 0 0 0 3.9 7.8v8.4a3.9 3.9 0 0 0 3.9 3.9h8.4a3.9 3.9 0 0 0 3.9-3.9V7.8a3.9 3.9 0 0 0-3.9-3.9H7.8zm8.8 1.4a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.9a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2z',
};

export default function Footer({ profile = {} }) {
    const rootRef = useRef(null);
    const socials = [
        ['GitHub', profile.github],
        ['LinkedIn', profile.linkedin],
        ['Facebook', profile.facebook],
        ['Instagram', profile.instagram],
    ].filter(([, href]) => href);

    // Statement fills outlined → solid gold (left to right) as it scrolls into view.
    useLayoutEffect(() => {
        if (prefersReducedMotion()) return;
        const ctx = gsap.context(() => {
            gsap.fromTo(
                '[data-footer-fill]',
                { clipPath: 'inset(0% 100% 0% 0%)' },
                { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '[data-footer-statement]', start: 'top 85%', end: 'bottom 55%', scrub: true } }
            );
        }, rootRef);
        return () => ctx.revert();
    }, []);

    return (
        <footer ref={rootRef} className="relative">
            <div className="trim" aria-hidden="true" />
            <div className="container-x pt-20 pb-10 md:pt-28">
                <p className="font-mono text-xs uppercase tracking-[0.28em] text-gold-text">Got a project in mind?</p>

                <p data-footer-statement className="relative mt-6 font-display text-[clamp(3rem,11vw,10rem)] uppercase leading-[1.02] tracking-normal">
                    <span className="text-outline block">{STATEMENT}</span>
                    <span data-footer-fill aria-hidden="true" className="absolute inset-0 block text-gold-text">
                        {STATEMENT}
                    </span>
                </p>

                <div className="mt-16 flex flex-col gap-6 border-t border-line pt-8 lg:flex-row lg:items-center lg:justify-between">
                    <p className="text-sm text-muted">© {new Date().getFullYear()} Lemuel G. Abellana</p>

                    <div className="flex items-center gap-2">
                        {socials.map(([label, href]) => (
                            <a
                                key={label}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={label}
                                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-muted transition hover:border-gold-text hover:text-gold-text"
                            >
                                <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                                    <path d={icons[label]} />
                                </svg>
                            </a>
                        ))}
                        <button
                            type="button"
                            onClick={() => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })}
                            aria-label="Back to top"
                            className="btn-glow ml-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-gold text-on-gold transition hover:-translate-y-0.5 hover:brightness-110"
                        >
                            <ArrowUp size={18} aria-hidden="true" />
                        </button>
                    </div>
                </div>

                <p className="mt-8 font-mono text-[0.68rem] uppercase leading-relaxed tracking-[0.18em] text-muted">
                    &ldquo;Commit to the Lord whatever you do, and he will establish your plans.&rdquo; — Proverbs 16:3
                </p>
            </div>
        </footer>
    );
}
