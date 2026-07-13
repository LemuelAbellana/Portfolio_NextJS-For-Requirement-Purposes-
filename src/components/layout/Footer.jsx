'use client';

export default function Footer({ links = [], profile = {} }) {
    const socials = [
        {
            label: 'Facebook',
            href: profile.facebook,
            icon: 'facebook',
        },
        {
            label: 'GitHub',
            href: profile.github,
            icon: 'github',
        },
        {
            label: 'Instagram',
            href: profile.instagram,
            icon: 'instagram',
        },
        {
            label: 'LinkedIn',
            href: profile.linkedin,
            icon: 'linkedin',
        },
    ];

    const contactEmail = profile.email ?? 'lemuelabellana84@gmail.com';

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <footer className="relative isolate overflow-hidden border-t border-[var(--color-primary)]/30 pt-10">
            <div className="section-grid-zoom" aria-hidden="true"></div>

            <div className="relative z-10 mx-auto w-full max-w-4xl px-6">
                <h2 className="text-center font-display text-[clamp(1.8rem,3.6vw,2.55rem)] leading-tight text-[var(--color-warm)]">
                    CONNECT WITH ME AND LET'S BUILD GREAT THINGS TOGETHER
                </h2>

                <a
                    href={`mailto:${contactEmail}`}
                    className="mx-auto mt-4 block w-fit text-center text-[clamp(1rem,2.2vw,1.2rem)] text-[var(--color-muted)] transition duration-200 hover:text-[var(--color-warm)]"
                    aria-label="Send an email"
                >
                    {contactEmail}
                </a>

                <div className="mt-6 flex items-center justify-center gap-4">
                    {socials.map((social) => (
                        <a
                            key={social.label}
                            href={social.href || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${social.label}`}
                            className={`rounded-full p-2 text-[var(--color-warm)]/90 transition duration-200 hover:scale-110 hover:text-[var(--color-warm)] hover:drop-shadow-[0_0_10px_rgba(253,185,39,0.45)]${!social.href ? ' pointer-events-none opacity-40' : ''}`}
                        >
                            <span className="inline-flex h-9 w-9 items-center justify-center" aria-hidden="true">
                                {social.icon === 'facebook' && (
                                    <svg viewBox="0 0 24 24" fill="currentColor" className="h-full w-full" role="img" aria-hidden="true">
                                        <path d="M22 12a10 10 0 1 0-11.6 9.9v-7h-2.1V12h2.1V9.8c0-2.1 1.3-3.3 3.2-3.3.9 0 1.9.2 1.9.2v2h-1.1c-1 0-1.4.6-1.4 1.3V12h2.4l-.4 2.9h-2V22A10 10 0 0 0 22 12z" />
                                    </svg>
                                )}
                                {social.icon === 'github' && (
                                    <svg viewBox="0 0 24 24" fill="currentColor" className="h-full w-full" role="img" aria-hidden="true">
                                        <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.9.6-3.5-1.2-3.5-1.2-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.6 1 1.6 1 .9 1.5 2.4 1.1 3 .8.1-.7.4-1.1.6-1.4-2.3-.3-4.7-1.1-4.7-5a3.9 3.9 0 0 1 1-2.7c-.1-.2-.4-1.3.1-2.7 0 0 .9-.3 2.8 1a9.8 9.8 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.5.1 2.7a3.9 3.9 0 0 1 1 2.7c0 3.9-2.4 4.7-4.7 5 .4.3.7 1 .7 2v3c0 .3.2.6.7.5A10 10 0 0 0 12 2z" />
                                    </svg>
                                )}
                                {social.icon === 'linkedin' && (
                                    <svg viewBox="0 0 24 24" fill="currentColor" className="h-full w-full" role="img" aria-hidden="true">
                                        <path d="M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6h.1c.5-.9 1.6-1.9 3.3-1.9 3.6 0 4.3 2.4 4.3 5.4v6.4zM5.3 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2zM7.1 20.5H3.5V9h3.6v11.5zM22 0H2C.9 0 0 .9 0 2v20c0 1.1.9 2 2 2h20c1.1 0 2-.9 2-2V2c0-1.1-.9-2-2-2z" />
                                    </svg>
                                )}
                                {social.icon === 'instagram' && (
                                    <svg viewBox="0 0 24 24" fill="currentColor" className="h-full w-full" role="img" aria-hidden="true">
                                        <path d="M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm0 1.9A3.9 3.9 0 0 0 3.9 7.8v8.4a3.9 3.9 0 0 0 3.9 3.9h8.4a3.9 3.9 0 0 0 3.9-3.9V7.8a3.9 3.9 0 0 0-3.9-3.9H7.8zm8.8 1.4a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.9a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2z" />
                                    </svg>
                                )}
                            </span>
                        </a>
                    ))}
                </div>

                <button
                    type="button"
                    className="mx-auto mt-7 block text-xs uppercase tracking-[0.14em] text-[var(--color-warm)]/75 transition hover:text-[var(--color-warm)]"
                    aria-label="Back to top"
                    onClick={scrollToTop}
                >
                    Back to Top
                </button>

                <div className="mt-6 pb-8 text-center text-xs tracking-[0.04em] text-[var(--color-muted)]/80">
                    Designed &amp; Coded by Lemuel G. Abellana <span className="px-1 text-[var(--color-warm)]">|</span> © 2026
                </div>
            </div>
        </footer>
    );
}
