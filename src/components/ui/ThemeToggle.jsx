'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import { prefersReducedMotion } from '@/lib/gsap';

// Browser UI colour (mobile address bar) follows the active page background.
const syncThemeColor = () => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    if (meta && bg) meta.setAttribute('content', bg);
};

const applyTheme = (next) => {
    document.documentElement.dataset.theme = next;
    try {
        localStorage.setItem('theme', next);
    } catch {}
    syncThemeColor();
    window.dispatchEvent(new CustomEvent('themechange', { detail: next }));
};

// Dark/light switch. The initial theme is applied before paint by the inline
// script in app/layout.jsx; this reads it back and flips it with a circular
// reveal from the button (View Transitions API), or instantly as a fallback.
export default function ThemeToggle({ className = '', compact = false }) {
    const [theme, setTheme] = useState('dark');
    const btnRef = useRef(null);

    useEffect(() => {
        setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
        syncThemeColor();
        // Keep multiple toggles (desktop + mobile) in sync.
        const sync = (e) => setTheme(e.detail);
        window.addEventListener('themechange', sync);
        return () => window.removeEventListener('themechange', sync);
    }, []);

    const toggle = () => {
        const next = theme === 'dark' ? 'light' : 'dark';
        const root = document.documentElement;
        // Freeze per-element colour transitions so everything switches as one.
        root.setAttribute('data-theme-switching', '');
        const done = () => root.removeAttribute('data-theme-switching');

        if (!document.startViewTransition || prefersReducedMotion()) {
            flushSync(() => applyTheme(next));
            requestAnimationFrame(() => requestAnimationFrame(done));
            return;
        }

        const r = btnRef.current.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

        const transition = document.startViewTransition(() => flushSync(() => applyTheme(next)));
        transition.ready
            .then(() =>
                root.animate(
                    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
                    { duration: 650, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' }
                )
            )
            .catch(() => {});
        transition.finished.finally(done);
    };

    const isDark = theme === 'dark';

    return (
        <button
            ref={btnRef}
            type="button"
            onClick={toggle}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Light theme' : 'Dark theme'}
            className={`inline-flex shrink-0 items-center justify-center rounded-full ${compact ? 'h-9 w-9 hover:bg-surface' : 'h-11 w-11 border border-line hover:border-purple-bright'} text-text transition hover:text-gold-text ${className}`}
        >
            {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>
    );
}
