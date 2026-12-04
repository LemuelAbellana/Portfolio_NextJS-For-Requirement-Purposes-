'use client';

import { useLayoutEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import Logo from '@/components/ui/Logo';
import { goTo } from '@/components/layout/PageTransition';
import { credentials } from '@/data/hero';

// Closing statement, set as two poster lines. The whole statement links to the contact form.
const EYEBROW = 'Have an idea?';
const LINES = ['Let’s make', 'it real.'];
const SUPPORT = 'Tell me what you’re building — I usually reply within 1–2 days.';
const POSITIONING = 'Web systems, mobile apps and AI automations — reliable, easy to use and delivered on time.';

// Dome geometry. The surface is 150% of the footer's width with a half-ellipse top, so the
// visible arc is the middle two-thirds of the ellipse: the edges drop ~0.26 × --dome-r
// (≈44px on phones, ≈96px on desktop). --dome-k (scrubbed 1.6 → 1) makes it settle as it surfaces.
const DOME_R = 'clamp(170px, 26vw, 400px)';
const domeRadius = {
    borderRadius: '50% 50% 0 0 / calc(var(--dome-r) * var(--dome-k, 1)) calc(var(--dome-r) * var(--dome-k, 1)) 0 0',
};

const headingCls = 'font-mono text-[0.68rem] uppercase tracking-[0.24em] text-gold-text';
const linkBase =
    'group/link inline-flex items-center gap-1 rounded-sm text-sm transition-colors hover:text-text focus-visible:text-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold';
const linkCls = `${linkBase} text-muted`;

const isActiveRoute = (pathname, href) => (href === '/' ? pathname === '/' : pathname === href || pathname?.startsWith(`${href}/`));

// "UIC" reads as the full name in visible copy.
const expand = (text) => text.replace(/\bUIC\b/g, 'University of the Immaculate Conception');

export default function Footer({ links = [], profile = {} }) {
    const rootRef = useRef(null);
    const pathname = usePathname();

    const pages = [{ href: '/', label: 'Home' }, ...links, { href: '/ask', label: 'Ask me' }];
    const connect = [
        ['GitHub', profile.github],
        ['LinkedIn', profile.linkedin],
        ['Facebook', profile.facebook],
        ['Instagram', profile.instagram],
        ['WhatsApp', profile.whatsapp],
    ].filter(([, href]) => href);
    const city = profile.location?.split(',').pop()?.trim();
    const place = city ? `${city}, PH` : '';

    // Same as Navbar: same page → smooth-scroll (to the hash, or the top); another route → 3D
    // page transition. Modified / middle clicks are left to the browser (new tab etc.).
    const go = (e, href, label) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const url = new URL(href, window.location.href);
        if (url.pathname !== window.location.pathname) return goTo(href, label);

        const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
        const el = url.hash && document.getElementById(url.hash.slice(1));
        if (window.location.hash) window.history.replaceState(window.history.state, '', url.pathname);
        if (el) el.scrollIntoView({ behavior, block: 'start' });
        else window.scrollTo({ top: 0, behavior });
    };

    useLayoutEffect(() => {
        if (prefersReducedMotion()) return;
        const root = rootRef.current;
        const ctx = gsap.context(() => {
            // 1. The dome surfaces: it enters steep and settles to its shallow resting curve.
            gsap.fromTo(
                root,
                { '--dome-k': 1.6 },
                { '--dome-k': 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top bottom', end: 'top 45%', scrub: 0.6 } }
            );

            // 2. The outlined statement fills gold → purple, left to right. The footer is the end
            // of the page, so the end is clamped to the max scroll: the fill is always 100% at the
            // bottom. If the statement is already on screen on a short page, it plays in once.
            const statement = root.querySelector('[data-footer-statement]');
            const from = { clipPath: 'inset(0% 100% 0% 0%)' };
            const to = { clipPath: 'inset(0% 0% 0% 0%)' };
            const startAt = statement.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.9;

            if (startAt <= 0) {
                gsap.fromTo('[data-footer-fill]', from, { ...to, duration: 1.4, ease: 'power2.inOut', delay: 0.3 });
                return;
            }
            gsap.fromTo('[data-footer-fill]', from, {
                ...to,
                ease: 'none',
                scrollTrigger: { trigger: statement, start: 'top 90%', end: 'clamp(bottom 60%)', scrub: 0.5 },
            });
        }, rootRef);
        return () => ctx.revert();
    }, []);

    return (
        <footer ref={rootRef} className="relative isolate overflow-hidden" style={{ '--dome-r': DOME_R }}>
            {/* Dome: a gold → purple hairline layer, with the surface sitting 2px lower on top of it.
                The page background shows in the corners. */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-[-25%] -z-10 w-[150%]">
                <div
                    className="absolute inset-0"
                    style={{
                        ...domeRadius,
                        background: 'linear-gradient(90deg, var(--purple-bright) 22%, var(--gold) 50%, var(--purple-bright) 78%)',
                    }}
                />
                <div className="absolute inset-x-0 top-[2px] bottom-0 overflow-hidden bg-elev" style={domeRadius}>
                    <div className="footer-wash absolute inset-x-[16.667%] top-0 h-[38rem] md:h-[46rem]" />
                </div>
            </div>
            {/* Crest mark: a small centre-court node where the hairline peaks. */}
            <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-px h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-elev bg-gold"
            />

            <div className="container-x pt-20 pb-8 md:pt-28 lg:pt-32">
                {/* Hero of the footer: the CTA, centred under the crest. */}
                <div className="flex flex-col items-center text-center">
                    <p className="font-mono text-xs uppercase tracking-[0.28em] text-gold-text">{EYEBROW}</p>

                    <Link
                        href="/#contact"
                        onClick={(e) => go(e, '/#contact', 'Contact')}
                        className="group mt-5 block w-fit rounded-sm focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-gold"
                    >
                        <span
                            data-footer-statement
                            className="relative block font-display text-[clamp(3rem,11vw,9.5rem)] uppercase leading-[0.95] tracking-normal"
                        >
                            <span className="text-outline block">
                                {LINES[0]}
                                <span className="block">
                                    {LINES[1]}
                                    <span
                                        aria-hidden="true"
                                        className="btn-glow relative -top-[0.06em] ml-[0.18em] inline-flex h-[0.6em] w-[0.6em] items-center justify-center rounded-full bg-gold align-middle text-on-gold transition-transform duration-300 group-hover:rotate-45 group-focus-visible:rotate-45 motion-reduce:transition-none"
                                    >
                                        <ArrowUpRight className="h-1/2 w-1/2" strokeWidth={2.5} />
                                    </span>
                                </span>
                            </span>
                            <span data-footer-fill aria-hidden="true" className="text-gradient-footer pointer-events-none absolute inset-0 block">
                                {LINES[0]}
                                <span className="block">
                                    {LINES[1]}
                                    {/* Invisible twin of the arrow so the centred lines align with the outline. */}
                                    <span className="invisible ml-[0.18em] inline-block h-[0.6em] w-[0.6em] align-middle" />
                                </span>
                            </span>
                        </span>
                        <span className="sr-only"> — start a project</span>
                    </Link>

                    <p className="mt-6 max-w-md text-base text-muted">{SUPPORT}</p>
                </div>

                {/* Columns under the curve. */}
                <div className="mt-16 grid gap-10 border-t border-line pt-12 sm:grid-cols-2 md:mt-20 lg:grid-cols-[1.5fr_0.8fr_0.9fr_1.3fr] lg:gap-12">
                    <div className="sm:col-span-2 lg:col-span-1">
                        <Link
                            href="/"
                            onClick={(e) => go(e, '/', 'Home')}
                            aria-label="Lemuel Abellana — home"
                            className="group inline-flex items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
                        >
                            <Logo className="h-10 w-10 shrink-0 transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-0.5" />
                            <span className="font-display text-xl uppercase leading-none tracking-wide text-text">{profile.name || 'Lemuel G. Abellana'}</span>
                        </Link>
                        {profile.title && <p className="mt-4 text-sm font-medium text-text">{profile.title}</p>}
                        <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">{POSITIONING}</p>
                    </div>

                    <nav aria-label="Footer">
                        <h2 className={headingCls}>Pages</h2>
                        <ul className="mt-4 space-y-2.5">
                            {pages.map((item) => {
                                const active = isActiveRoute(pathname, item.href);
                                return (
                                    <li key={item.href}>
                                        <Link
                                            href={item.href}
                                            onClick={(e) => go(e, item.href, item.label)}
                                            aria-current={active ? 'page' : undefined}
                                            className={`${linkBase} ${active ? 'text-text' : 'text-muted'}`}
                                        >
                                            {item.label}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>

                    <div>
                        <h2 className={headingCls}>Connect</h2>
                        <ul className="mt-4 space-y-2.5">
                            {profile.email && (
                                <li>
                                    <a href={`mailto:${profile.email}`} className={`${linkCls} break-all`}>
                                        {profile.email}
                                    </a>
                                </li>
                            )}
                            {connect.map(([label, href]) => (
                                <li key={label}>
                                    <a href={href} target="_blank" rel="noopener noreferrer" className={linkCls}>
                                        {label}
                                        <ArrowUpRight
                                            aria-hidden="true"
                                            className="h-3.5 w-3.5 text-purple-text opacity-0 transition-opacity group-hover/link:opacity-100 group-focus-visible/link:opacity-100"
                                        />
                                        <span className="sr-only"> (opens in a new tab)</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {credentials?.length > 0 && (
                        <div>
                            <h2 className={headingCls}>Credentials</h2>
                            <ul className="mt-4 space-y-2.5">
                                {credentials.map((item) => (
                                    <li key={item} className="flex gap-2.5 text-sm leading-snug text-muted">
                                        <span aria-hidden="true" className="mt-[0.45em] h-1 w-1 shrink-0 rounded-full bg-purple-bright" />
                                        {expand(item)}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                {/* Bottom bar. */}
                <div className="mt-14 flex flex-col gap-5 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-muted">
                        © {new Date().getFullYear()} {profile.name || 'Lemuel G. Abellana'}
                        {place && <span> · {place}</span>}
                    </p>
                    <button
                        type="button"
                        onClick={() => window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })}
                        className="group inline-flex w-fit items-center gap-3 rounded-full font-mono text-[0.68rem] uppercase tracking-[0.22em] text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
                    >
                        Back to top
                        <span className="btn-glow inline-flex h-9 w-9 items-center justify-center rounded-full bg-gold text-on-gold transition-transform duration-300 motion-safe:group-hover:-translate-y-0.5">
                            <ArrowUp size={16} aria-hidden="true" />
                        </span>
                    </button>
                </div>

                <p className="mt-6 font-mono text-[0.62rem] uppercase leading-relaxed tracking-[0.18em] text-muted">
                    &ldquo;Commit to the Lord whatever you do, and he will establish your plans.&rdquo; — Proverbs 16:3
                </p>
            </div>
        </footer>
    );
}
