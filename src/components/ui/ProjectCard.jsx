'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, ExternalLink, Github } from 'lucide-react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';

export const projectImageSrc = (project) => (project?.image ? `/assets/images/projects/${project.image}` : null);

export const pad = (n) => String(n).padStart(2, '0');

const initials = (name = '') =>
    name
        .replace(/[^A-Za-z0-9\s-]/g, '')
        .split(/[\s-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('');

/** Token-based stand-in for a missing image: purple half-court lines + hollow gold monogram. Works in both themes. */
function ProjectPlaceholder({ project, className = '', initialsClassName }) {
    return (
        <div aria-hidden="true" className={`absolute inset-0 grid place-items-center overflow-hidden bg-elev ${className}`}>
            <svg className="absolute inset-0 h-full w-full text-purple-bright/35" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="12" y="12" width="376" height="226" />
                <line x1="200" y1="12" x2="200" y2="238" />
                <circle cx="200" cy="125" r="36" />
                <rect x="12" y="82" width="74" height="86" />
                <rect x="314" y="82" width="74" height="86" />
                <path d="M12 34 H40 A100 100 0 0 1 40 216 H12" />
                <path d="M388 34 H360 A100 100 0 0 0 360 216 H388" />
            </svg>
            <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-purple/20 to-transparent" />
            <span className={`text-outline relative font-display leading-none ${initialsClassName}`}>{initials(project.name)}</span>
        </div>
    );
}

/**
 * Project image that fills its (relative, overflow-hidden) parent. Falls back to a themed
 * court-line placeholder with the project's monogram when there is no image or it fails to load.
 */
export function ProjectMedia({ project, className = '', initialsClassName = 'text-7xl', ...imgProps }) {
    const [broken, setBroken] = useState(false);
    const src = projectImageSrc(project);

    if (!src || broken) return <ProjectPlaceholder project={project} className={className} initialsClassName={initialsClassName} />;

    return (
        <Image
            src={src}
            alt={`${project.name} preview`}
            fill
            sizes="(max-width: 639px) 100vw, 75vw" // wider than the frame: object-cover crops the sides
            onError={() => setBroken(true)}
            className={`object-cover ${className}`}
            {...imgProps}
        />
    );
}

/**
 * Cursor-follow "View case study" chip. Put <FollowChip ref={chipRef} /> inside a positioned,
 * overflow-hidden media box and spread `handlers` on any ancestor that receives the pointer
 * (the media button itself, or the whole card). The chip trails a mouse pointer while it is over
 * the media box, hides when it leaves, and sits centred for keyboard focus. Touch never shows it.
 * Reduced motion: no trailing, the chip simply appears in the centre.
 */
export function useFollowChip() {
    const chipRef = useRef(null);
    const quick = useRef(null);

    const show = (on) => chipRef.current?.toggleAttribute('data-on', on);
    const place = (x, y, glide) => {
        const el = chipRef.current;
        if (!glide) {
            quick.current = null; // next glide starts from this spot
            gsap.set(el, { x, y, overwrite: true });
            return;
        }
        quick.current ??= { x: gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3' }), y: gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3' }) };
        quick.current.x(x);
        quick.current.y(y);
    };

    const handlers = {
        onPointerMove(e) {
            const el = chipRef.current;
            const box = el?.offsetParent;
            if (!box || e.pointerType !== 'mouse') return;
            const r = box.getBoundingClientRect();
            const x = e.clientX - r.left;
            const y = e.clientY - r.top;
            if (x < 0 || y < 0 || x > r.width || y > r.height) {
                show(false);
                return;
            }
            if (prefersReducedMotion()) place(r.width / 2, r.height / 2, false);
            else place(x, y, el.hasAttribute('data-on'));
            show(true);
        },
        onPointerLeave() {
            show(false);
        },
        onFocus(e) {
            const box = chipRef.current?.offsetParent;
            // Only the case-study trigger shows it (not the Live / GitHub links).
            if (!box || !e.target.matches('[aria-haspopup="dialog"]:focus-visible')) return;
            place(box.clientWidth / 2, box.clientHeight / 2, false);
            show(true);
        },
        onBlur() {
            show(false);
        },
    };

    return { chipRef, handlers };
}

/** The chip itself (decorative: the trigger it sits in carries the accessible name). */
export function FollowChip({ ref, label = 'View project' }) {
    return (
        <span
            ref={ref}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-20 inline-flex -translate-x-1/2 -translate-y-1/2 scale-50 items-center gap-1.5 whitespace-nowrap rounded-full bg-gold px-4 py-2 font-mono text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-on-gold opacity-0 shadow-lg transition-[opacity,scale] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-on:scale-100 data-on:opacity-100 motion-reduce:transition-none"
        >
            {label} <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
    );
}

/** Small icon-and-label links for live demo / source, only when URLs exist. */
export function ProjectLinks({ project, className = '' }) {
    if (!project.live && !project.github) return null;
    const cls =
        'relative z-10 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-sm font-semibold text-text transition hover:border-gold hover:text-gold-text';
    return (
        <>
            {project.live && (
                <a href={project.live} target="_blank" rel="noopener noreferrer" className={`${cls} ${className}`}>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" /> Live
                    <span className="sr-only"> demo of {project.name} (opens in new tab)</span>
                </a>
            )}
            {project.github && (
                <a href={project.github} target="_blank" rel="noopener noreferrer" className={`${cls} ${className}`}>
                    <Github className="h-4 w-4" aria-hidden="true" /> GitHub
                    <span className="sr-only"> source of {project.name} (opens in new tab)</span>
                </a>
            )}
        </>
    );
}

/**
 * Editorial card for the /projects grid. The title is the trigger; its ::after stretches
 * over the whole card, image included, so clicking the picture opens the case study too
 * (Live/GitHub links sit above it with z-10 and stay clickable). One tab stop, Enter/Space work.
 * A gold "View case study" chip trails the pointer over the picture (see useFollowChip).
 * Props: project, onOpen(project), index (optional, 0-based, shown as "01").
 */
export default function ProjectCard({ project, onOpen, index }) {
    const { chipRef, handlers } = useFollowChip();
    return (
        <article {...handlers} className="group relative flex h-full flex-col">
            <div className="relative isolate aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-elev transition-colors duration-300 group-hover:border-purple-bright/70">
                <ProjectMedia
                    project={project}
                    loading={index < 3 ? 'eager' : 'lazy'}
                    sizes="(max-width: 639px) 100vw, (max-width: 1279px) 60vw, 35rem"
                    initialsClassName="text-[clamp(4rem,9vw,6rem)]"
                    className="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                <FollowChip ref={chipRef} />
            </div>

            <div className="flex flex-1 flex-col pt-4 lg:pt-5">
                <p className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-muted lg:text-[0.7rem]">
                    {index !== undefined && <span className="text-gold-text">{pad(index + 1)}</span>}
                    <span aria-hidden="true" className="h-px w-6 bg-line" />
                    <span className="text-purple-text">{project.category}</span>
                </p>

                <h2 className="mt-2.5 font-display text-[1.625rem] uppercase leading-[0.95] tracking-tight text-text md:text-[1.75rem] lg:mt-3">
                    <button
                        type="button"
                        onClick={() => onOpen?.(project)}
                        aria-haspopup="dialog"
                        className="cursor-pointer text-left uppercase transition-colors group-hover:text-gold-text focus-visible:outline-none! after:absolute after:inset-[-0.5rem] after:cursor-pointer after:rounded-[1.25rem] focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-gold"
                    >
                        <span className="sr-only">View project: </span>
                        {project.name}
                    </button>
                </h2>

                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted lg:line-clamp-1 lg:leading-[1.25rem]" title={project.description}>
                    {project.description}
                </p>

                <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-[0.06em] text-muted lg:mt-4 lg:text-[0.68rem] lg:tracking-[0.12em]" aria-label="Technologies and topics">
                    {project.tags.map((tag, i) => (
                        <li key={tag} className="flex items-center gap-3">
                            {i > 0 && <span aria-hidden="true" className="h-1 w-1 rounded-full bg-line" />}
                            {tag}
                        </li>
                    ))}
                </ul>

                {(project.live || project.github) && (
                    <div className="mt-auto flex flex-wrap gap-2 pt-4 lg:pt-5">
                        <ProjectLinks project={project} />
                    </div>
                )}
            </div>
        </article>
    );
}
