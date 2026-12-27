'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Maximize2, X } from 'lucide-react';
import Tag from '@/components/ui/Tag';
import { ProjectLinks, ProjectMedia, pad, projectImageSrc } from '@/components/ui/ProjectCard';
import { useBackToClose } from '@/lib/useBackToClose';

const toList = (value) => {
    if (!value) return [];
    return Array.isArray(value) ? value.filter(Boolean) : [value];
};

/**
 * Case-study sections from the optional fields. When an optional field is missing we fall
 * back to existing copy, but label it honestly (e.g. "Overview" instead of "Problem").
 */
export const getCaseStudy = (project) => {
    const approach = toList(project.approach);
    const results = toList(project.results);
    const features = toList(project.features);
    return {
        problem: project.problem || project.description,
        problemLabel: project.problem ? 'Problem' : 'Overview',
        role: project.role,
        approach,
        // Shown as their own section; when there is no explicit approach they carry that slot.
        features,
        results: results.length ? results : toList(project.outcome),
        resultsLabel: results.length ? 'Results' : 'Outcome',
    };
};

const iconBtn =
    'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-text transition disabled:pointer-events-none disabled:opacity-40';
const navBtn = `${iconBtn} hover:border-purple-bright hover:text-purple-text`;
const closeBtn = `${iconBtn} hover:border-gold hover:text-gold-text`;

/**
 * Accessible case-study dialog, rendered in a portal so transformed/pinned parents
 * don't break fixed positioning. Esc / Back / backdrop / close button dismiss it; focus moves
 * in on open, is trapped, and returns to the trigger on close; page scroll is locked.
 *
 * Props: project, open, onClose
 * Optional: onPrev, onNext (enable prev/next buttons and ←/→ keys), index (0-based), total,
 *           prevProject, nextProject (names shown in the footer navigation).
 */
export default function CaseStudyModal({ project, open, onClose, onPrev, onNext, index, total, prevProject, nextProject }) {
    const [mounted, setMounted] = useState(false);
    const dialogRef = useRef(null);
    const scrollRef = useRef(null);
    const closeRef = useRef(null);
    const returnFocusRef = useRef(null);
    const titleId = useId();
    const reduce = useReducedMotion();
    const handlers = useRef({});
    handlers.current = { onClose, onPrev, onNext };

    useEffect(() => setMounted(true), []);
    useBackToClose(open, onClose);

    useEffect(() => {
        if (!open) return;

        returnFocusRef.current = document.activeElement;
        // Lock <html>, not <body>: html has overflow-x set, so body overflow never reaches the viewport.
        const { overflow } = document.documentElement.style;
        const { paddingRight } = document.body.style;
        const scrollbar = window.innerWidth - document.documentElement.clientWidth;
        document.documentElement.style.overflow = 'hidden';
        if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

        const focusTimer = setTimeout(() => closeRef.current?.focus(), 30);

        const onKeyDown = (event) => {
            const { onClose: close, onPrev: prev, onNext: next } = handlers.current;
            if (event.key === 'Escape') {
                event.stopPropagation();
                close?.();
                return;
            }
            if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !event.altKey && !event.metaKey && !event.ctrlKey) {
                const go = event.key === 'ArrowLeft' ? prev : next;
                if (go) {
                    event.preventDefault();
                    go();
                }
                return;
            }
            if (event.key !== 'Tab' || !dialogRef.current) return;
            const focusables = dialogRef.current.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (!dialogRef.current.contains(document.activeElement)) {
                event.preventDefault();
                first.focus();
            } else if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };
        document.addEventListener('keydown', onKeyDown);

        return () => {
            clearTimeout(focusTimer);
            document.removeEventListener('keydown', onKeyDown);
            document.documentElement.style.overflow = overflow;
            document.body.style.paddingRight = paddingRight;
            const el = returnFocusRef.current;
            if (el && typeof el.focus === 'function') el.focus({ preventScroll: true });
        };
    }, [open]);

    // Prev/next swaps the content in place: start the new project at the top.
    const name = project?.name;
    useEffect(() => {
        if (open && scrollRef.current) scrollRef.current.scrollTop = 0;
    }, [name, open]);

    if (!mounted || !project) return null;

    const study = getCaseStudy(project);
    const hasNav = Boolean(onPrev || onNext) && (total === undefined || total > 1);
    const counter = index !== undefined && total ? `${pad(index + 1)} / ${pad(total)}` : null;
    // Small screens get a full-screen sheet that slides up; larger ones a centred panel.
    const sheet = window.matchMedia('(max-width: 639px)').matches;

    const bullets = (items) => (
        <ul className="space-y-2.5">
            {items.map((item) => (
                <li key={item} className="flex gap-3">
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-gold-text" aria-hidden="true" />
                    <span>{item}</span>
                </li>
            ))}
        </ul>
    );

    const sections = [
        { label: study.problemLabel, body: <p>{study.problem}</p> },
        study.approach.length > 0 && { label: 'Approach', body: bullets(study.approach) },
        study.features.length > 0 && { label: study.approach.length ? 'Features' : 'Key features', body: bullets(study.features) },
        study.results.length > 0 && { label: study.resultsLabel, body: study.results.map((item) => <p key={item}>{item}</p>) },
    ].filter(Boolean);

    const meta = [
        ['Category', project.category, 'text-purple-text'],
        ['Role', project.role, 'text-text'],
    ].filter(([, v]) => v);

    return createPortal(
        <AnimatePresence>
            {open && (
                <motion.div
                    key="case-study"
                    className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6 lg:p-10 [@media(max-height:500px)]:p-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduce ? 0 : 0.25 }}
                >
                    <button type="button" tabIndex={-1} aria-label="Close project details" className="absolute inset-0 cursor-default bg-bg/90 lg:bg-bg/80 lg:backdrop-blur-md" onClick={onClose} />

                    <motion.div
                        ref={dialogRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={titleId}
                        className="relative flex h-[100dvh] w-full flex-col overflow-hidden border-line bg-surface text-text shadow-card sm:h-auto sm:max-h-[min(92dvh,64rem)] sm:max-w-4xl [@media(max-height:500px)]:max-h-dvh sm:rounded-3xl sm:border"
                        initial={reduce ? false : sheet ? { y: '100%' } : { opacity: 0, y: 32, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={reduce ? { opacity: 0 } : sheet ? { y: '100%' } : { opacity: 0, y: 24, scale: 0.98 }}
                        transition={reduce ? { duration: 0 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    >
                        {/* Sticky bar: counter, prev/next, close. */}
                        <div className="flex shrink-0 items-center gap-2 border-b border-line bg-surface px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:px-6 lg:py-3">
                            <p className="mr-auto truncate font-mono text-xs uppercase tracking-[0.12em] text-muted lg:text-[0.7rem] lg:tracking-[0.24em]">
                                <span className="max-[429px]:sr-only">Project details</span>{counter && <span className="text-purple-text"><span className="max-[429px]:hidden"> · </span>{counter}</span>}
                            </p>
                            {hasNav && (
                                <>
                                    <button type="button" onClick={onPrev} disabled={!onPrev} aria-label="Previous project" title="Previous (←)" className={navBtn}>
                                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                    <button type="button" onClick={onNext} disabled={!onNext} aria-label="Next project" title="Next (→)" className={navBtn}>
                                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                    <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />
                                </>
                            )}
                            <button ref={closeRef} type="button" onClick={onClose} aria-label="Close project details" className={closeBtn}>
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>

                        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                            <motion.div
                                key={project.name}
                                initial={reduce ? false : { opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: reduce ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
                            >
                                <div className="relative aspect-[16/10] overflow-hidden border-b border-line bg-elev sm:aspect-[2/1]">
                                    <ProjectMedia project={project} loading="eager" sizes="(max-width: 895px) 100vw, 56rem" initialsClassName="text-[clamp(5rem,14vw,9rem)]" />
                                    {projectImageSrc(project) && (
                                        <a
                                            href={projectImageSrc(project)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`Open the full image of ${project.name} (new tab)`}
                                            className="absolute bottom-3 right-3 inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-bg text-text lg:hidden"
                                        >
                                            <Maximize2 className="h-4 w-4" aria-hidden="true" />
                                        </a>
                                    )}
                                </div>

                                <div className="px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-6 md:px-10 md:pb-12 md:pt-10">
                                    <h2 id={titleId} className="font-display text-[clamp(2.25rem,6vw,4rem)] uppercase leading-[0.92] tracking-tight">
                                        {project.name}
                                    </h2>

                                    <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
                                        {meta.map(([label, value, tone]) => (
                                            <div key={label}>
                                                <dt className="font-mono text-xs uppercase tracking-[0.2em] text-muted lg:text-[0.65rem] lg:tracking-[0.24em]">{label}</dt>
                                                <dd className={`mt-1 text-sm font-semibold ${tone}`}>{value}</dd>
                                            </div>
                                        ))}
                                    </dl>

                                    {project.tags?.length > 0 && (
                                        <ul className="mt-5 flex flex-wrap gap-2 lg:mt-6" aria-label="Technologies and topics">
                                            {project.tags.map((tag) => (
                                                <Tag key={tag} as="li">
                                                    {tag}
                                                </Tag>
                                            ))}
                                        </ul>
                                    )}

                                    {(project.live || project.github) && (
                                        <div className="mt-6 flex flex-wrap gap-3">
                                            <ProjectLinks project={project} />
                                        </div>
                                    )}

                                    <dl className="mt-8 border-t border-line lg:mt-10">
                                        {sections.map((row, i) => (
                                            <div key={row.label} className="grid gap-3 border-b border-line py-6 md:grid-cols-[11rem_1fr] md:gap-8">
                                                <dt className="font-mono text-xs uppercase tracking-[0.22em] text-muted md:pt-1 lg:text-[0.7rem]">
                                                    <span className="text-purple-text">{pad(i + 1)}</span> {row.label}
                                                </dt>
                                                <dd className="space-y-2 leading-relaxed text-text md:text-[1.05rem]">{row.body}</dd>
                                            </div>
                                        ))}
                                    </dl>

                                    {hasNav && (prevProject || nextProject) && (
                                        <nav aria-label="More projects" className="mt-10 grid gap-3 sm:grid-cols-2">
                                            {[
                                                [onPrev, prevProject, 'Previous', ArrowLeft],
                                                [onNext, nextProject, 'Next', ArrowRight],
                                            ].map(([go, p, label, Icon]) =>
                                                go && p ? (
                                                    <button
                                                        key={label}
                                                        type="button"
                                                        onClick={go}
                                                        className={`group flex flex-col gap-2 rounded-2xl border border-line p-5 transition hover:border-purple-bright hover:bg-surface items-start text-left ${label === 'Next' ? 'sm:items-end sm:text-right' : ''}`}
                                                    >
                                                        <span className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-muted transition-colors lg:text-[0.65rem] lg:tracking-[0.24em] group-hover:text-purple-text">
                                                            {label === 'Previous' && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
                                                            {label} project
                                                            {label === 'Next' && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
                                                        </span>
                                                        <span className="font-display text-xl uppercase leading-tight text-text transition-colors group-hover:text-gold-text">{p.name}</span>
                                                    </button>
                                                ) : null
                                            )}
                                        </nav>
                                    )}
                                </div>
                            </motion.div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}
