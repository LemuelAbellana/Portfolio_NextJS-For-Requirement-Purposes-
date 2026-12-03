'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { homeSections } from '@/data/site';
import ThemeToggle from '@/components/ui/ThemeToggle';
import SoundToggle from '@/components/ui/SoundToggle';
import Button from '@/components/ui/Button';

// Section id a link points at ('/' maps to the hero, id "home").
const targetOf = (item) => item?.id ?? (item?.href === '/' ? 'home' : null);
const hrefOf = (item) => (item.id ? `/#${item.id}` : item.href);

export default function Navbar({ links = [] }) {
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(null);
    const [hidden, setHidden] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [pill, setPill] = useState(null); // sliding indicator {left, width}
    const [hovered, setHovered] = useState(null);
    const headerRef = useRef(null);
    const listRef = useRef(null);
    const overlayRef = useRef(null);
    const toggleRef = useRef(null);

    // Smooth-scroll on the home page; elsewhere the /#id href navigates normally.
    const onLinkClick = (e, item) => {
        setOpen(false);
        if (window.location.pathname !== '/') return;
        const id = targetOf(item);
        const el = id && document.getElementById(id);
        if (!el) return;
        e.preventDefault();
        if (window.location.hash) window.history.replaceState({}, '', '/');
        if (id === 'home') window.scrollTo({ top: 0, behavior: 'smooth' });
        else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    // Highlight the link for whichever home section crosses the viewport middle.
    useEffect(() => {
        if (window.location.pathname !== '/') return;
        const els = homeSections.map((id) => document.getElementById(id)).filter(Boolean);
        if (!els.length) return;
        const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), {
            rootMargin: '-45% 0px -50% 0px',
        });
        els.forEach((el) => io.observe(el));
        return () => io.disconnect();
    }, []);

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

    // Indicator slides to the hovered link, otherwise to the active section's link.
    useLayoutEffect(() => {
        const list = listRef.current;
        if (!list) return;
        const place = () => {
            const key = hovered ?? active;
            const el = key && list.querySelector(`[data-key="${key}"]`);
            setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
        };
        place();
        window.addEventListener('resize', place);
        return () => window.removeEventListener('resize', place);
    }, [active, hovered, scrolled]);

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
            ctx.revert();
            toggleRef.current?.focus({ preventScroll: true }); // return focus to the menu button
        };
    }, [open]);

    return (
        <>
            <header
                ref={headerRef}
                className={`fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-out ${hidden && !open ? '-translate-y-[150%]' : ''}`}
            >
                <nav
                    aria-label="Main navigation"
                    className={`mx-auto flex items-center justify-between gap-3 border transition-[width,max-width,margin,height,padding,border-radius,border-color,background-color,box-shadow] duration-500 ease-out ${
                        scrolled || open
                            ? 'site-nav mt-3 h-14 w-[calc(100%-1.5rem)] max-w-[70rem] rounded-full border-line px-2 pl-5 shadow-card'
                            : 'mt-0 h-20 w-full max-w-[80rem] rounded-none border-transparent px-5 md:px-8'
                    }`}
                >
                    <a href="/" onClick={(e) => onLinkClick(e, { href: '/' })} className="group flex shrink-0 items-center gap-2.5" aria-label="Lemuel Abellana — home">
                        <span className="font-display text-2xl uppercase leading-none tracking-tight text-text">LGA</span>
                        <span className="h-1.5 w-1.5 rounded-full bg-gold transition-transform duration-300 group-hover:scale-150" aria-hidden="true" />
                        <span className="hidden font-mono text-[0.68rem] uppercase tracking-[0.22em] text-muted xl:inline">Lemuel Abellana</span>
                    </a>

                    <ul ref={listRef} onMouseLeave={() => setHovered(null)} className="relative hidden items-center lg:flex">
                        <span
                            aria-hidden="true"
                            className={`absolute inset-y-0 rounded-full border border-line bg-surface transition-[left,width,opacity] duration-300 ease-out ${pill ? 'opacity-100' : 'opacity-0'}`}
                            style={pill ? { left: pill.left, width: pill.width } : undefined}
                        />
                        {links.map((item) => {
                            const key = targetOf(item) ?? item.label;
                            const isActive = active && targetOf(item) === active;
                            return (
                                <li key={item.label} className="relative">
                                    <a
                                        data-key={key}
                                        href={hrefOf(item)}
                                        onClick={(e) => onLinkClick(e, item)}
                                        onMouseEnter={() => setHovered(key)}
                                        onFocus={() => setHovered(key)}
                                        onBlur={() => setHovered(null)}
                                        aria-current={isActive ? 'location' : undefined}
                                        className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors hover:text-text ${isActive ? 'text-text' : 'text-muted'}`}
                                    >
                                        {isActive && <span aria-hidden="true" className="h-1 w-1 rounded-full bg-gold" />}
                                        {item.label}
                                    </a>
                                </li>
                            );
                        })}
                    </ul>

                    <div className="flex shrink-0 items-center gap-2">
                        <div className="flex items-center rounded-full border border-line p-0.5">
                            <SoundToggle compact />
                            <ThemeToggle compact />
                        </div>
                        {/* Wrapper controls visibility: Button's own inline-flex would override `hidden`. Hidden only on very narrow phones. */}
                        <span className="hidden min-[360px]:block">
                            <Button href="/#contact" onClick={(e) => onLinkClick(e, { id: 'contact' })}>
                                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                                Let&rsquo;s talk
                            </Button>
                        </span>
                        <button
                            ref={toggleRef}
                            type="button"
                            onClick={() => setOpen((v) => !v)}
                            aria-label={open ? 'Close menu' : 'Open menu'}
                            aria-expanded={open}
                            aria-controls="mobile-menu"
                            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-text transition hover:border-gold-text hover:text-gold-text lg:hidden"
                        >
                            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
                        </button>
                    </div>
                </nav>
            </header>

            {open && (
                <div id="mobile-menu" ref={overlayRef} className="menu-overlay fixed inset-0 z-40 flex flex-col overflow-y-auto pt-24 pb-10 lg:hidden">
                    <div className="trim-thin absolute inset-x-0 top-16" aria-hidden="true" />
                    <ul className="container-x flex-1 space-y-1">
                        {links.map((item, i) => {
                            const isActive = active && targetOf(item) === active;
                            return (
                                <li key={item.label} className="overflow-hidden">
                                    <a
                                        data-menu-link
                                        href={hrefOf(item)}
                                        onClick={(e) => onLinkClick(e, item)}
                                        aria-current={isActive ? 'location' : undefined}
                                        className={`flex items-baseline gap-4 font-display text-[clamp(2.75rem,13vw,4.5rem)] uppercase leading-[1.02] tracking-tight transition-colors hover:text-gold-text ${isActive ? 'text-gold-text' : 'text-text'}`}
                                    >
                                        <span aria-hidden="true" className="font-mono text-xs tracking-[0.2em] text-muted">{String(i).padStart(2, '0')}</span>
                                        {item.label}
                                    </a>
                                </li>
                            );
                        })}
                    </ul>
                    <div data-menu-foot className="container-x mt-10 flex flex-wrap items-center gap-4 border-t border-line pt-8">
                        <Button href="/#contact" onClick={(e) => onLinkClick(e, { id: 'contact' })} size="lg">
                            Let&rsquo;s talk
                        </Button>
                        <span className="font-mono text-[0.68rem] uppercase tracking-[0.22em] text-muted">Davao City, PH · Remote</span>
                    </div>
                </div>
            )}
        </>
    );
}
