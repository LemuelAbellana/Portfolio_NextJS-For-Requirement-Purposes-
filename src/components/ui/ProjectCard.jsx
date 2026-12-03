'use client';

import { useState } from 'react';
import { ArrowUpRight, ExternalLink, Github } from 'lucide-react';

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

/** Token-based stand-in for a missing image: half-court lines + hollow Anton monogram. Works in both themes. */
function ProjectPlaceholder({ project, className = '', initialsClassName }) {
    return (
        <div aria-hidden="true" className={`absolute inset-0 grid place-items-center overflow-hidden bg-elev ${className}`}>
            <svg className="absolute inset-0 h-full w-full text-line" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="12" y="12" width="376" height="226" />
                <line x1="200" y1="12" x2="200" y2="238" />
                <circle cx="200" cy="125" r="36" />
                <rect x="12" y="82" width="74" height="86" />
                <rect x="314" y="82" width="74" height="86" />
                <path d="M12 34 H40 A100 100 0 0 1 40 216 H12" />
                <path d="M388 34 H360 A100 100 0 0 0 360 216 H388" />
            </svg>
            <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-gold/10 to-transparent" />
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
        <img
            src={src}
            alt={`${project.name} preview`}
            loading="lazy"
            decoding="async"
            onError={() => setBroken(true)}
            className={`absolute inset-0 h-full w-full object-cover ${className}`}
            {...imgProps}
        />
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
 * over the whole card so the card is one big click target (and shows the focus ring).
 * Props: project, onOpen(project), index (optional, 0-based, shown as "01").
 */
export default function ProjectCard({ project, onOpen, index }) {
    return (
        <article className="group relative flex h-full flex-col">
            <div className="relative isolate aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-elev transition-colors duration-300 group-hover:border-gold/60">
                <ProjectMedia
                    project={project}
                    initialsClassName="text-[clamp(4rem,9vw,6rem)]"
                    className="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                <span
                    aria-hidden="true"
                    className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-gold text-on-gold opacity-0 transition duration-300 group-hover:opacity-100 group-focus-within:opacity-100"
                >
                    <ArrowUpRight className="h-5 w-5" />
                </span>
            </div>

            <div className="flex flex-1 flex-col pt-5">
                <p className="flex items-center gap-3 font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted">
                    {index !== undefined && <span className="text-gold-text">{pad(index + 1)}</span>}
                    <span aria-hidden="true" className="h-px w-6 bg-line" />
                    <span>{project.category}</span>
                </p>

                <h2 className="mt-3 font-display text-2xl uppercase leading-[0.95] tracking-tight text-text md:text-[1.75rem]">
                    <button
                        type="button"
                        onClick={() => onOpen?.(project)}
                        aria-haspopup="dialog"
                        className="text-left uppercase transition-colors group-hover:text-gold-text focus-visible:outline-none! after:absolute after:inset-[-0.5rem] after:rounded-[1.25rem] focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-gold"
                    >
                        {project.name}
                        <span className="sr-only">, open case study</span>
                    </button>
                </h2>

                <p className="mt-2 line-clamp-1 text-sm text-muted" title={project.description}>
                    {project.description}
                </p>

                <ul className="mt-4 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[0.68rem] uppercase tracking-[0.12em] text-muted" aria-label="Technologies and topics">
                    {project.tags.map((tag, i) => (
                        <li key={tag} className="flex items-center gap-3">
                            {i > 0 && <span aria-hidden="true" className="h-1 w-1 rounded-full bg-line" />}
                            {tag}
                        </li>
                    ))}
                </ul>

                {(project.live || project.github) && (
                    <div className="mt-auto flex flex-wrap gap-2 pt-5">
                        <ProjectLinks project={project} />
                    </div>
                )}
            </div>
        </article>
    );
}
