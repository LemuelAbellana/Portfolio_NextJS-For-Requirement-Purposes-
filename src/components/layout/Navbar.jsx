'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Sparkles, X } from 'lucide-react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import ThemeToggle from '@/components/ui/ThemeToggle';
import SoundToggle from '@/components/ui/SoundToggle';
import Button from '@/components/ui/Button';
import Logo from '@/components/ui/Logo';
import { goTo } from '@/components/layout/PageTransition';

const isActiveRoute = (pathname, href) => pathname === href || pathname?.startsWith(`${href}/`);

// Header: logo (home), route links, Ask me, sound/theme toggles, Let's talk. Below lg only the logo,
// Let's talk and the menu button stay in the bar; everything else is in the menu.
// Home-page sections aren't listed — visitors reach them by scrolling.
export default function Navbar({ links = [] }) {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const [hidden, setHidden] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const headerRef = useRef(null);
    const overlayRef = useRef(null);
    const toggleRef = useRef(null);

    // Same page → smooth-scroll (to the hash, or the top). Another route → 3D page transition.
    // Modified / middle clicks are left to the browser (new tab etc.).
    const go = (e, href, label) => {
        flushSync(() => setOpen(false)); // unlock the page first: a locked page ignores the scroll below
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const url = new URL(href, window.location.href);
        if (url.pathname !== window.location.pathname) return goTo(href, label);

        const el = url.hash && document.getElementById(url.hash.slice(1));
        if (window.location.hash) window.history.replaceState(window.history.state, '', url.pathname);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Transparent bar at the top → floating glass pill once scrolled. Hide on scroll down, show on scroll up.
    useEffect(() => {
        let last = window.scrollY;
        setScrolled(last > 24);
        const onScroll = () => {
            const y = window.scrollY;
            setScrolled(y > 24);
            if (Math.abs(y - last) < 6) return;
            setHidden(y > last && y > 160);
            last = y;
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // Mobile menu (modal): Esc closes, Tab is trapped in header + menu, the rest
    // of the page is inert, body scroll lock, staggered reveal, focus returns.
    useLayoutEffect(() => {
        if (!open) return;
        const root = document.documentElement;
        const header = headerRef.current;
        const overlay = overlayRef.current;
        root.style.overflow = 'hidden';

        // Siblings of the nav (main, footer, …) become inert while the menu is open.
        const inerted = [...(header?.parentElement?.children ?? [])].filter((el) => el !== header && el !== overlay && !el.inert);
        inerted.forEach((el) => (el.inert = true));

        const focusables = () =>
            [...header.querySelectorAll('a[href], button:not([disabled])'), ...overlay.querySelectorAll('a[href], button:not([disabled])')].filter(
                (el) => el.getClientRects().length > 0
            );
        const onKey = (e) => {
            if (e.key === 'Escape') return setOpen(false);
            if (e.key !== 'Tab') return;
            const list = focusables();
            if (!list.length) return;
            const first = list[0];
            const last = list[list.length - 1];
            if (e.shiftKey && (document.activeElement === first || !list.includes(document.activeElement))) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && (document.activeElement === last || !list.includes(document.activeElement))) {
                e.preventDefault();
                first.focus();
            }
        };
        window.addEventListener('keydown', onKey);
        overlay?.querySelector('a')?.focus({ preventScroll: true });
        // Rotating a tablet to desktop width hides the menu: close it so the page isn't left locked.
        const mq = window.matchMedia('(min-width: 1024px)');
        const onWide = () => mq.matches && setOpen(false);
        mq.addEventListener('change', onWide);

        const ctx = gsap.context(() => {
            if (prefersReducedMotion()) return;
            gsap.from(overlay, { opacity: 0, duration: 0.35, ease: 'power2.out' }); // opacity only: visibility:hidden would drop focus
            gsap.from('[data-menu-link]', { yPercent: 110, duration: 0.7, ease: 'power4.out', stagger: 0.05 });
            gsap.from('[data-menu-foot]', { autoAlpha: 0, y: 16, duration: 0.5, delay: 0.3 });
        }, overlayRef);
        return () => {
            root.style.overflow = '';
            inerted.forEach((el) => (el.inert = false));
            window.removeEventListener('keydown', onKey);
            mq.removeEventListener('change', onWide);
            ctx.revert();
            toggleRef.current?.focus({ preventScroll: true }); // return focus to the menu button
        };
    }, [open]);

    const menuLinks = [...links, { href: '/ask', label: 'Ask me' }];
    const letsTalk = (e) => go(e, '/#contact', 'Contact');

    return (
        <>
            <header
                ref={headerRef}
                className={`fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-out ${hidden && !open ? '-translate-y-[150%]' : ''}`}
            >
                <nav
                    aria-label="Main navigation"
                    // Below lg the bar keeps the pill's size and only its colours fade in (no layout animation on phones).
                    className={`mx-auto mt-3 flex h-14 w-[calc(100%-1.5rem)] items-center justify-between gap-3 rounded-full border pl-2.5 pr-[7px] transition-colors duration-300 ease-out md:w-[calc(100%-2.5rem)] lg:transition-[width,max-width,margin,height,padding,border-radius,border-color,background-color,box-shadow] lg:duration-500 ${
                        scrolled || open
                            ? 'site-nav border-line shadow-card lg:w-[calc(100%-1.5rem)] lg:max-w-[70rem] lg:pl-5 lg:pr-2'
                            : 'border-transparent lg:mt-0 lg:h-20 lg:w-full lg:max-w-[80rem] lg:rounded-none lg:px-8'
                    }`}
                >
                    <Link
                        href="/"
                        onClick={(e) => go(e, '/', 'Home')}
                        aria-current={pathname === '/' ? 'page' : undefined}
                        className="group flex min-h-11 min-w-11 shrink-0 lg:min-w-0 items-center gap-2.5"
                        aria-label="Lemuel Abellana — home"
                    >
                        <Logo className="h-7 w-7 text-text transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-0.5 md:h-8 md:w-8" />
                        <span className="hidden border-l border-line pl-2.5 font-mono text-[0.68rem] uppercase tracking-[0.22em] text-muted transition-colors group-hover:text-text xl:inline">
                            Lemuel Abellana
                        </span>
                    </Link>

                    <ul className="hidden items-center gap-1 lg:flex">
                        {links.map((item) => {
                            const isActive = isActiveRoute(pathname, item.href);
                            return (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        onClick={(e) => go(e, item.href, item.label)}
                                        aria-current={isActive ? 'page' : undefined}
                                        className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors hover:text-text ${
                                            isActive ? 'text-text' : 'text-muted'
                                        }`}
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={`h-1 w-1 rounded-full bg-gold transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}`}
                                        />
                                        {item.label}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>

                    <div className="flex shrink-0 items-center gap-2">
                        <Link
                            href="/ask"
                            onClick={(e) => go(e, '/ask', 'Ask me')}
                            aria-label="Ask Lemuel's assistant"
                            aria-current={isActiveRoute(pathname, '/ask') ? 'page' : undefined}
                            title="Ask about Lemuel"
                            className={`hidden h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-sm font-medium text-text transition hover:border-purple-bright hover:text-gold-text lg:inline-flex ${
                                isActiveRoute(pathname, '/ask') ? 'border-purple-bright' : 'border-line'
                            }`}
                        >
                            <Sparkles className="h-4 w-4 text-gold-text" aria-hidden="true" />
                            Ask me
                        </Link>
                        <div className="hidden items-center rounded-full border border-line p-0.5 lg:flex transition-colors hover:border-purple-bright/50">
                            <SoundToggle compact />
                            <ThemeToggle compact />
                        </div>
                        <Button href="/#contact" onClick={letsTalk}>
                            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                            Let&rsquo;s talk
                        </Button>
                        <button
                            ref={toggleRef}
                            type="button"
                            onClick={() => setOpen((v) => !v)}
                            aria-label={open ? 'Close menu' : 'Open menu'}
                            aria-expanded={open}
                            aria-controls="mobile-menu"
                            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-text transition hover:border-purple-bright hover:bg-surface hover:text-gold-text lg:hidden"
                        >
                            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
                        </button>
                    </div>
                </nav>
            </header>

            {open && (
                <div id="mobile-menu" ref={overlayRef} className="fixed inset-0 z-40 flex flex-col overflow-y-auto overscroll-contain bg-bg pt-24 pb-[max(1.5rem,env(safe-area-inset-bottom))] landscape:pt-20 lg:hidden">
                    <ul className="container-x grid flex-1 content-start gap-1 landscape:grid-cols-2">
                        {menuLinks.map((item, i) => {
                            const isActive = isActiveRoute(pathname, item.href);
                            return (
                                <li key={item.href} className="overflow-hidden">
                                    <Link
                                        data-menu-link
                                        href={item.href}
                                        onClick={(e) => go(e, item.href, item.label)}
                                        aria-current={isActive ? 'page' : undefined}
                                        className={`flex items-baseline gap-4 font-display text-[clamp(2.75rem,min(13vw,10svh),4.5rem)] uppercase leading-[1.02] tracking-tight transition-colors hover:text-gold-text ${
                                            isActive ? 'text-gold-text' : 'text-text'
                                        }`}
                                    >
                                        <span aria-hidden="true" className={`font-mono text-xs tracking-[0.2em] ${isActive ? 'text-purple-text' : 'text-muted'}`}>
                                            {String(i + 1).padStart(2, '0')}
                                        </span>
                                        {item.label}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                    <div data-menu-foot className="container-x mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-6 landscape:mt-4">
                        <Button href="/#contact" onClick={letsTalk} size="lg">
                            Let&rsquo;s talk
                        </Button>
                        <SoundToggle className="ml-auto sm:ml-0" />
                        <ThemeToggle />
                        <span className="w-full pt-2 font-mono text-xs uppercase tracking-[0.18em] text-muted sm:order-first sm:mr-auto sm:w-auto sm:pt-0">Davao City, PH · Remote</span>
                    </div>
                </div>
            )}
        </>
    );
}
