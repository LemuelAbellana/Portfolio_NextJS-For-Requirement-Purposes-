'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, LayoutGrid, List, Search, X } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Button from '@/components/ui/Button';
import ProjectCard, { ProjectMedia, pad } from '@/components/ui/ProjectCard';
import CaseStudyModal from '@/components/ui/CaseStudyModal';
import { projects } from '@/data/projects';
import { profile } from '@/data/profile';
import { navLinks } from '@/data/site';

// Everything below is derived from the data, never typed in by hand.
const categoryCounts = projects.reduce((acc, p) => acc.set(p.category, (acc.get(p.category) ?? 0) + 1), new Map());
const categories = [['All', projects.length], ...categoryCounts];
const stats = [
    [projects.length, 'Projects'],
    [categoryCounts.size, categoryCounts.size === 1 ? 'Discipline' : 'Disciplines'],
    [projects.filter((p) => p.featured).length, 'Featured'],
];
const numberOf = new Map(projects.map((p, i) => [p.name, i])); // stable number per project, independent of filters

const VIEWS = [
    ['grid', 'Grid', LayoutGrid],
    ['list', 'Index', List],
];

/** Mirrors the Navbar's hide-on-scroll-down rule so the sticky filter bar can slide up into its place. */
function useNavHidden() {
    const [hidden, setHidden] = useState(false);
    useEffect(() => {
        let last = window.scrollY;
        const onScroll = () => {
            const y = window.scrollY;
            if (Math.abs(y - last) < 6) return;
            setHidden(y > last && y > 160);
            last = y;
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);
    return hidden;
}

/** Typographic index. On fine pointers a preview follows the cursor (transform only, rAF-throttled). */
function ProjectIndex({ items, onOpen }) {
    const previewRef = useRef(null);
    const frame = useRef(0);
    const [canPreview, setCanPreview] = useState(false);
    const [active, setActive] = useState(null);

    useEffect(() => {
        const mq = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
        const update = () => setCanPreview(mq.matches);
        update();
        mq.addEventListener('change', update);
        return () => {
            mq.removeEventListener('change', update);
            cancelAnimationFrame(frame.current);
        };
    }, []);

    const place = (x, y) => {
        const el = previewRef.current;
        if (!el) return;
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            const w = el.offsetWidth;
            const h = el.offsetHeight;
            const left = Math.min(x + 28, window.innerWidth - w - 16);
            const top = Math.min(Math.max(y - h / 2, 16), window.innerHeight - h - 16);
            el.style.transform = `translate3d(${left}px, ${top}px, 0)`;
        });
    };

    const rowProps = (project) =>
        canPreview
            ? {
                  onPointerEnter: (e) => {
                      place(e.clientX, e.clientY);
                      setActive(project.name);
                  },
                  onPointerMove: (e) => place(e.clientX, e.clientY),
                  onFocus: (e) => {
                      if (!e.currentTarget.matches(':focus-visible')) return;
                      const r = e.currentTarget.getBoundingClientRect();
                      place(r.right - (previewRef.current?.offsetWidth ?? 0) - 120, r.top + r.height / 2);
                      setActive(project.name);
                  },
              }
            : {};

    return (
        <div onPointerLeave={() => setActive(null)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setActive(null)}>
            <div aria-hidden="true" className="hidden grid-cols-[4rem_minmax(0,1fr)_8rem_minmax(0,14rem)_2.75rem] gap-6 border-b border-line pb-3 font-mono text-[0.65rem] uppercase tracking-[0.24em] text-muted md:grid">
                <span>No.</span>
                <span>Project</span>
                <span>Category</span>
                <span>Role</span>
                <span />
            </div>

            <ol>
                {items.map((project) => (
                    <li key={project.name} className="border-b border-line">
                        <button
                            type="button"
                            aria-haspopup="dialog"
                            onClick={() => onOpen(project)}
                            {...rowProps(project)}
                            className="group grid w-full grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-x-4 py-5 text-left transition-colors hover:bg-elev/60 md:grid-cols-[4rem_minmax(0,1fr)_8rem_minmax(0,14rem)_2.75rem] md:gap-x-6 md:py-6"
                        >
                            <span className="font-mono text-xs tracking-[0.2em] text-gold-text">{pad(numberOf.get(project.name) + 1)}</span>
                            <span className="min-w-0">
                                <span className="block font-display text-[clamp(1.5rem,3.4vw,2.75rem)] uppercase leading-[0.95] tracking-tight text-text transition-[color,transform] duration-300 group-hover:translate-x-2 group-hover:text-gold-text motion-reduce:group-hover:translate-x-0">
                                    {project.name}
                                </span>
                                <span className="mt-1.5 block font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted md:hidden">
                                    {project.category} · {project.role}
                                </span>
                            </span>
                            <span className="hidden font-mono text-xs uppercase tracking-[0.18em] text-muted md:block">{project.category}</span>
                            <span className="hidden truncate text-sm text-muted md:block">{project.role}</span>
                            <span
                                aria-hidden="true"
                                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-muted transition group-hover:border-gold group-hover:bg-gold group-hover:text-on-gold"
                            >
                                <ArrowUpRight className="h-4 w-4" />
                            </span>
                        </button>
                    </li>
                ))}
            </ol>

            {canPreview && (
                <div
                    ref={previewRef}
                    aria-hidden="true"
                    className="pointer-events-none fixed left-0 top-0 z-30 w-[22rem] will-change-transform"
                    style={{ transform: 'translate3d(-100vw, 0, 0)' }}
                >
                    <div
                        className={`relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-elev shadow-card transition-[opacity,scale] duration-300 ease-out ${
                            active ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
                        }`}
                    >
                        {items.map((project) => (
                            <div key={project.name} className={`absolute inset-0 transition-opacity duration-300 ${active === project.name ? 'opacity-100' : 'opacity-0'}`}>
                                <ProjectMedia project={project} alt="" loading="eager" initialsClassName="text-8xl" />
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function ProjectsView() {
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('All');
    const [view, setView] = useState('grid');
    const [caseName, setCaseName] = useState(null);
    const [caseOpen, setCaseOpen] = useState(false);
    const navHidden = useNavHidden();
    const reduce = useReducedMotion();
    const resultsRef = useRef(null);
    const barRef = useRef(null);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return projects.filter((p) => {
            if (category !== 'All' && p.category !== category) return false;
            if (!q) return true;
            return [p.name, p.description, p.role, p.category, ...(p.tags ?? []), ...(p.features ?? [])].join(' ').toLowerCase().includes(q);
        });
    }, [query, category]);

    // Prev/next walk the filtered list (wrapping), so the modal follows what's on screen.
    const caseIndex = filtered.findIndex((p) => p.name === caseName);
    const caseProject = caseIndex >= 0 ? filtered[caseIndex] : projects.find((p) => p.name === caseName) ?? null;
    const step = (dir) => {
        if (caseIndex < 0 || filtered.length < 2) return undefined;
        const target = filtered[(caseIndex + dir + filtered.length) % filtered.length];
        return { project: target, go: () => setCaseName(target.name) };
    };
    const prev = step(-1);
    const next = step(1);

    const openCase = (project) => {
        setCaseName(project.name);
        setCaseOpen(true);
    };

    // When the bar is stuck and the results change, bring the top of the results back into view.
    const keepResultsInView = () => {
        const el = resultsRef.current;
        const barBottom = barRef.current?.getBoundingClientRect().bottom ?? 0;
        if (el && el.getBoundingClientRect().top < barBottom - 1) el.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    };
    const chooseCategory = (c) => {
        setCategory(c);
        keepResultsInView();
    };
    const chooseView = (v) => {
        setView(v);
        keepResultsInView();
    };
    const reset = () => {
        setQuery('');
        setCategory('All');
    };

    const listKey = `${view}-${category}`;
    // Always pass `animate` so a late reduced-motion value still lands on the final state.
    const enter = (i) => ({
        initial: reduce ? false : { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        transition: reduce ? { duration: 0 } : { duration: 0.5, delay: Math.min(i, 8) * 0.05, ease: [0.22, 1, 0.36, 1] },
    });

    return (
        <div className="relative z-10 min-h-screen text-text">
            <Navbar links={navLinks} />

            <main id="main-content" className="pt-24 md:pt-32">
                {/* Header */}
                <header className="container-x pb-10 md:pb-14">
                    <Button href="/#projects" variant="ghost">
                        <ArrowLeft aria-hidden="true" /> Back to home
                    </Button>

                    <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
                        <div>
                            <p className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] text-gold-text">
                                Project index
                                <span aria-hidden="true" className="trim-thin w-16" />
                            </p>
                            <h1 className="mt-5 flex items-start gap-3 font-display text-[clamp(3.5rem,13vw,10rem)] uppercase leading-[0.85] tracking-tight text-text">
                                All work
                                <sup aria-hidden="true" className="text-outline top-0 mt-[0.08em] text-[0.32em] leading-none">
                                    {pad(projects.length)}
                                </sup>
                            </h1>
                            <p className="mt-6 max-w-xl text-muted md:text-lg">
                                University systems, mobile apps, event builds and design work. Open any project for the problem, the approach and how it turned out.
                            </p>
                        </div>

                        <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:w-[21rem]">
                            {stats.map(([value, label]) => (
                                <div key={label} className="flex flex-col-reverse gap-1 bg-bg px-3 py-4 sm:px-4">
                                    <dt className="font-mono text-[0.6rem] uppercase leading-snug tracking-[0.18em] text-muted sm:text-[0.65rem]">{label}</dt>
                                    <dd className="font-display text-3xl leading-none text-text sm:text-4xl">{pad(value)}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </header>

                {/* Sticky filter bar — sits under the navbar and slides up when the navbar hides. */}
                <div
                    ref={barRef}
                    className="sticky z-30 border-y border-line bg-bg/85 backdrop-blur-md transition-[top] duration-500 ease-out supports-[backdrop-filter]:bg-bg/70"
                    style={{ top: navHidden ? 0 : '4rem' }}
                >
                    <div className="container-x flex flex-col gap-3 py-3 md:flex-row md:items-center md:gap-4">
                        <div
                            role="group"
                            aria-label="Filter by category"
                            className="-mx-5 -my-1.5 flex gap-2 overflow-x-auto px-5 py-1.5 [scrollbar-width:none] md:-mx-1.5 md:flex-1 md:px-1.5 [&::-webkit-scrollbar]:hidden"
                        >
                            {categories.map(([c, count]) => {
                                const on = category === c;
                                return (
                                    <button
                                        key={c}
                                        type="button"
                                        aria-pressed={on}
                                        onClick={() => chooseCategory(c)}
                                        className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 font-mono text-[0.7rem] uppercase tracking-[0.16em] transition ${
                                            on ? 'border-gold bg-gold text-on-gold' : 'border-line text-muted hover:border-gold hover:text-gold-text'
                                        }`}
                                    >
                                        {c}
                                        <span className={on ? 'opacity-70' : 'text-gold-text'}>{pad(count)}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex items-center gap-2">
                            <label className="relative block min-w-0 flex-1 md:w-64 md:flex-none">
                                <span className="sr-only">Search projects</span>
                                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                                <input
                                    type="search"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Escape' && query && setQuery('')}
                                    placeholder="Search name, tech, role…"
                                    className="min-h-10 w-full rounded-full border border-line bg-surface pl-10 pr-4 text-sm text-text placeholder:text-muted focus:border-gold [&::-webkit-search-cancel-button]:hidden"
                                />
                                {query && (
                                    <button
                                        type="button"
                                        onClick={() => setQuery('')}
                                        aria-label="Clear search"
                                        className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-gold-text"
                                    >
                                        <X className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                )}
                            </label>

                            <div role="group" aria-label="Layout" className="flex shrink-0 rounded-full border border-line p-0.5">
                                {VIEWS.map(([v, label, Icon]) => (
                                    <button
                                        key={v}
                                        type="button"
                                        aria-pressed={view === v}
                                        onClick={() => chooseView(v)}
                                        className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 font-mono text-[0.65rem] uppercase tracking-[0.16em] transition ${
                                            view === v ? 'bg-text text-bg' : 'text-muted hover:text-text'
                                        }`}
                                    >
                                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span className="hidden sm:inline">{label}</span>
                                        <span className="sr-only sm:hidden">{label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Results */}
                <section ref={resultsRef} aria-label="Projects" className="container-x scroll-mt-44 pb-24 pt-8 md:scroll-mt-32 md:pt-10">
                    <p className="mb-8 font-mono text-[0.7rem] uppercase tracking-[0.22em] text-muted" aria-live="polite">
                        Showing <span className="text-gold-text">{pad(filtered.length)}</span> of {pad(projects.length)}
                        {category !== 'All' && <> · {category}</>}
                        {query.trim() && <> · “{query.trim()}”</>}
                    </p>

                    {filtered.length === 0 ? (
                        <div className="flex flex-col items-start gap-4 border-y border-line py-16">
                            <p className="font-display text-[clamp(2.5rem,6vw,4.5rem)] uppercase leading-none text-text">Nothing matches</p>
                            <p className="max-w-md text-muted">
                                No project fits {query.trim() ? <>“{query.trim()}”</> : 'this filter'}
                                {category !== 'All' && <> in {category}</>}. Try a broader keyword or another category.
                            </p>
                            <Button variant="outline" onClick={reset}>
                                Clear filters
                            </Button>
                        </div>
                    ) : view === 'grid' ? (
                        <ul key={listKey} className="grid gap-x-8 gap-y-14 sm:grid-cols-2 xl:grid-cols-3">
                            {filtered.map((project, i) => (
                                <motion.li key={project.name} {...enter(i)}>
                                    <ProjectCard project={project} index={numberOf.get(project.name)} onOpen={openCase} />
                                </motion.li>
                            ))}
                        </ul>
                    ) : (
                        <motion.div key={listKey} {...enter(0)}>
                            <ProjectIndex items={filtered} onOpen={openCase} />
                        </motion.div>
                    )}
                </section>

                {/* Closing CTA */}
                <section aria-labelledby="projects-cta" className="border-t border-line">
                    <div className="container-x flex flex-col gap-8 py-16 md:flex-row md:items-end md:justify-between md:py-24">
                        <div>
                            <p className="font-mono text-xs uppercase tracking-[0.28em] text-gold-text">Next up</p>
                            <h2 id="projects-cta" className="mt-4 font-display text-[clamp(2.5rem,7vw,5.5rem)] uppercase leading-[0.9] tracking-tight text-text">
                                Have a project <span className="text-gold-text">in mind?</span>
                            </h2>
                        </div>
                        <Button href="/#contact" size="lg" className="self-start md:self-auto">
                            Start a conversation <ArrowRight aria-hidden="true" />
                        </Button>
                    </div>
                </section>
            </main>

            <Footer links={navLinks} profile={profile} />
            <CaseStudyModal
                project={caseProject}
                open={caseOpen && Boolean(caseProject)}
                onClose={() => setCaseOpen(false)}
                onPrev={prev?.go}
                onNext={next?.go}
                prevProject={prev?.project}
                nextProject={next?.project}
                index={caseIndex >= 0 ? caseIndex : undefined}
                total={caseIndex >= 0 ? filtered.length : undefined}
            />
        </div>
    );
}
