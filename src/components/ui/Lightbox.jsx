'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, ImageOff, X } from 'lucide-react';

const pad = (n) => String(n).padStart(2, '0');

/** Index-based lightbox state: `open(i)` shows items[i], `close()` hides it. */
export function useLightbox() {
    const [index, setIndex] = useState(null);
    const open = useCallback((i) => setIndex(i), []);
    const close = useCallback(() => setIndex(null), []);
    return { index, open, close, setIndex };
}

/**
 * Accessible image lightbox for a list of { title, image, category?, date?, description? }.
 * ←/→ (or swipe on touch) step through items, Esc / backdrop / close button dismiss it.
 * Focus moves in, is trapped, and returns to the trigger; <html> scroll is locked.
 */
export default function Lightbox({ items = [], index, onClose, onIndexChange }) {
    const [mounted, setMounted] = useState(false);
    const [dir, setDir] = useState(1);
    const dialogRef = useRef(null);
    const closeRef = useRef(null);
    const returnFocusRef = useRef(null);
    const swipeRef = useRef(null);
    const titleId = useId();
    const descId = useId();
    const reduce = useReducedMotion();

    const isOpen = index !== null && index !== undefined && Boolean(items[index]);
    const total = items.length;
    const item = isOpen ? items[index] : null;

    // Latest values for the keydown listener without re-binding it on every step.
    const stateRef = useRef({});
    stateRef.current = { index, total, onClose, onIndexChange };

    const go = useCallback((step) => {
        const { index: i, total: n, onIndexChange: change } = stateRef.current;
        if (n < 2 || i === null || i === undefined) return;
        setDir(step);
        change?.((i + step + n) % n);
    }, []);

    useEffect(() => setMounted(true), []);

    useEffect(() => {
        if (!isOpen) return;

        returnFocusRef.current = document.activeElement;
        const html = document.documentElement;
        const prevOverflow = html.style.overflow;
        const prevPadding = document.body.style.paddingRight;
        const scrollbar = window.innerWidth - html.clientWidth;
        html.style.overflow = 'hidden';
        if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

        const focusTimer = setTimeout(() => closeRef.current?.focus(), 30);

        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                stateRef.current.onClose?.();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                go(1);
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                go(-1);
            } else if (e.key === 'Tab' && dialogRef.current) {
                const focusables = dialogRef.current.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])');
                if (!focusables.length) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (!dialogRef.current.contains(document.activeElement)) {
                    e.preventDefault();
                    first.focus();
                } else if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        };
        document.addEventListener('keydown', onKeyDown);

        return () => {
            clearTimeout(focusTimer);
            document.removeEventListener('keydown', onKeyDown);
            html.style.overflow = prevOverflow;
            document.body.style.paddingRight = prevPadding;
            const el = returnFocusRef.current;
            if (el && typeof el.focus === 'function') el.focus({ preventScroll: true });
        };
    }, [isOpen, go]);

    // Warm the cache for the neighbours so stepping feels instant.
    useEffect(() => {
        if (!isOpen || total < 2) return;
        [items[(index + 1) % total], items[(index - 1 + total) % total]].forEach((n) => {
            if (n?.image) new window.Image().src = n.image;
        });
    }, [isOpen, index, items, total]);

    // Simple touch swipe: a horizontal drag of 50px+ steps through the set.
    const onPointerDown = (e) => {
        if (e.pointerType !== 'mouse') swipeRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e) => {
        const start = swipeRef.current;
        swipeRef.current = null;
        if (!start) return;
        const dx = e.clientX - start.x;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - start.y)) go(dx < 0 ? 1 : -1);
    };

    if (!mounted) return null;

    const navBtn =
        'grid h-11 w-11 place-items-center rounded-full border border-line bg-surface text-text transition hover:border-gold hover:text-gold-text disabled:opacity-40';
    const ease = [0.22, 1, 0.36, 1];
    // `custom` carries the step direction so the leaving image exits the opposite way.
    const shift = reduce ? 0 : 40;
    const slide = {
        enter: (d) => ({ opacity: 0, x: d * shift }),
        center: { opacity: 1, x: 0 },
        exit: (d) => ({ opacity: 0, x: d * -shift }),
    };

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    key="lightbox"
                    className="fixed inset-0 z-[9000] flex items-center justify-center p-3 sm:p-6 md:p-10"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduce ? 0 : 0.25 }}
                >
                    <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-bg/85 backdrop-blur-md" />

                    <motion.div
                        ref={dialogRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={titleId}
                        aria-describedby={item.description ? descId : undefined}
                        className="relative flex max-h-full w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-line bg-surface text-text shadow-card lg:flex-row"
                        initial={reduce ? false : { opacity: 0, scale: 0.96, y: 16 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 10 }}
                        transition={reduce ? { duration: 0 } : { duration: 0.4, ease }}
                    >
                        {/* Image stage */}
                        <div
                            className="relative flex min-h-[38vh] flex-1 touch-pan-y select-none items-center justify-center overflow-hidden bg-elev lg:min-h-[78vh]"
                            onPointerDown={onPointerDown}
                            onPointerUp={onPointerUp}
                            onPointerCancel={() => (swipeRef.current = null)}
                        >
                            <AnimatePresence initial={false} mode="popLayout" custom={dir}>
                                <motion.div
                                    key={index}
                                    custom={dir}
                                    variants={slide}
                                    className="flex h-full w-full items-center justify-center"
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ duration: reduce ? 0 : 0.35, ease }}
                                >
                                    {item.image ? (
                                        <img src={item.image} alt={item.title} draggable={false} className="max-h-[52vh] w-full object-contain lg:max-h-[78vh]" />
                                    ) : (
                                        <span className="flex flex-col items-center gap-3 p-10 font-mono text-xs uppercase tracking-[0.2em] text-muted">
                                            <ImageOff className="h-8 w-8" aria-hidden="true" />
                                            No photo yet
                                        </span>
                                    )}
                                </motion.div>
                            </AnimatePresence>
                        </div>

                        {/* Caption panel */}
                        <div className="relative flex max-h-[45vh] shrink-0 flex-col border-t border-line lg:max-h-none lg:w-[24rem] lg:border-l lg:border-t-0">
                            <div className="trim shrink-0" aria-hidden="true" />
                            <div className="flex items-center justify-between gap-4 px-6 pt-5">
                                <p className="font-mono text-xs tracking-[0.2em] text-muted">
                                    <span className="text-gold-text">{pad(index + 1)}</span> / {pad(total)}
                                </p>
                                <button
                                    ref={closeRef}
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Close viewer"
                                    className="grid h-11 w-11 place-items-center rounded-full border border-line text-text transition hover:border-gold hover:text-gold-text"
                                >
                                    <X className="h-5 w-5" aria-hidden="true" />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto px-6 pb-6 pt-4 md:px-8" aria-live="polite">
                                {(item.category || item.date) && (
                                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[0.7rem] uppercase tracking-[0.24em] text-gold-text">
                                        {item.category}
                                        {item.category && item.date && <span aria-hidden="true" className="h-px w-4 bg-line" />}
                                        {item.date && <span className="text-muted">{item.date}</span>}
                                    </p>
                                )}
                                <h2 id={titleId} className="mt-3 font-display text-3xl uppercase leading-[0.95] tracking-tight text-text md:text-4xl">
                                    {item.title}
                                </h2>
                                {item.description && (
                                    <p id={descId} className="mt-4 leading-relaxed text-muted">
                                        {item.description}
                                    </p>
                                )}
                            </div>

                            {total > 1 && (
                                <div className="flex items-center justify-between gap-3 border-t border-line px-6 py-4">
                                    <button type="button" onClick={() => go(-1)} aria-label="Previous image" className={navBtn}>
                                        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                                    </button>
                                    <p className="hidden font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted sm:block">
                                        <kbd className="font-mono">←</kbd> <kbd className="font-mono">→</kbd> to browse
                                    </p>
                                    <button type="button" onClick={() => go(1)} aria-label="Next image" className={navBtn}>
                                        <ArrowRight className="h-5 w-5" aria-hidden="true" />
                                    </button>
                                </div>
                            )}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}
