'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';
import SeeMoreLink from '@/components/ui/SeeMoreLink';
import Tag from '@/components/ui/Tag';
import CaseStudyModal from '@/components/ui/CaseStudyModal';
import { ProjectLinks, ProjectMedia } from '@/components/ui/ProjectCard';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { sound } from '@/lib/sound';
import { projects } from '@/data/projects';

const featured = projects.filter((p) => p.featured);
const pad = (n) => String(n).padStart(2, '0');
const GALLERY_QUERY = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)';

function Panel({ project, index, horizontal, onOpen }) {
    return (
        <article data-panel className={`card flex flex-col overflow-hidden ${horizontal ? 'w-[min(70vw,900px)] shrink-0' : 'w-full'}`}>
            <div className={`relative w-full overflow-hidden border-b border-line ${horizontal ? 'aspect-[16/9] max-h-[50vh]' : 'aspect-[16/10]'}`}>
                <ProjectMedia project={project} data-gallery-img="" initialsClassName="text-[clamp(5rem,12vw,10rem)]" />
            </div>

            <div className={`flex flex-1 gap-5 p-6 md:p-8 ${horizontal ? 'flex-row items-end justify-between gap-10' : 'flex-col'}`}>
                <div className="min-w-0">
                    <div className="flex items-baseline gap-4">
                        <span aria-hidden="true" className="text-outline font-display text-4xl leading-none md:text-5xl">
                            {pad(index + 1)}
                        </span>
                        <span className="font-mono text-[0.7rem] uppercase tracking-[0.22em] text-gold-text">{project.role}</span>
                    </div>
                    <h3 className="mt-3 font-display text-[clamp(2rem,3.6vw,3.25rem)] uppercase leading-[0.92] tracking-tight text-text">{project.name}</h3>
                    <p className="mt-3 line-clamp-2 max-w-xl text-muted">{project.description}</p>
                    <ul className="mt-4 flex flex-wrap gap-2" aria-label="Technologies and topics">
                        {project.tags.map((tag) => (
                            <Tag key={tag} as="li">
                                {tag}
                            </Tag>
                        ))}
                    </ul>
                </div>

                <div className={`mt-auto flex shrink-0 gap-2 ${horizontal ? 'flex-col items-stretch' : 'flex-wrap'}`}>
                    <button
                        type="button"
                        onClick={() => onOpen(project)}
                        aria-haspopup="dialog"
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-on-gold transition hover:brightness-110"
                    >
                        Case study <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only"> for {project.name}</span>
                    </button>
                    <ProjectLinks project={project} className="justify-center" />
                </div>
            </div>
        </article>
    );
}

export default function ProjectsSection() {
    const root = useRef(null);
    const pinRef = useRef(null);
    const trackRef = useRef(null);
    const counterRef = useRef(null);
    const barRef = useRef(null);
    const [horizontal, setHorizontal] = useState(false);
    const [caseProject, setCaseProject] = useState(null);
    const [caseOpen, setCaseOpen] = useState(false);

    const openCase = (project) => {
        setCaseProject(project);
        setCaseOpen(true);
    };
    const caseIndex = caseProject ? featured.findIndex((p) => p.name === caseProject.name) : -1;
    const step = (dir) => {
        if (caseIndex < 0) return;
        setCaseProject(featured[(caseIndex + dir + featured.length) % featured.length]);
    };

    // Switch to the pinned horizontal gallery only on large screens without reduced motion.
    useEffect(() => {
        const mm = gsap.matchMedia();
        mm.add(GALLERY_QUERY, () => {
            setHorizontal(true);
            return () => setHorizontal(false);
        });
        return () => mm.revert();
    }, []);

    useEffect(() => {
        if (!horizontal) return;
        const track = trackRef.current;
        const distance = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);

        let lastPanel = -1;
        const ctx = gsap.context(() => {
            const scroll = gsap.to(track, {
                x: () => -distance(),
                ease: 'none',
                scrollTrigger: {
                    trigger: pinRef.current,
                    start: 'top top',
                    end: () => `+=${distance()}`,
                    pin: true,
                    // Created after the other sections' triggers (needs the horizontal re-render),
                    // so refresh it first or everything below miscalculates the pin spacing.
                    refreshPriority: 1,
                    scrub: 0.6,
                    invalidateOnRefresh: true,
                    onUpdate: (self) => {
                        gsap.set(barRef.current, { scaleX: self.progress });
                        const i = Math.min(featured.length - 1, Math.floor(self.progress * featured.length));
                        if (counterRef.current) counterRef.current.textContent = pad(i + 1);
                        // Soft swoosh each time a new project slides into place (not on every scroll tick).
                        if (i !== lastPanel) {
                            if (lastPanel !== -1) sound.slide(i > lastPanel ? 1 : -1);
                            lastPanel = i;
                        }
                    },
                },
            });

            // Each image settles from 1.1 to 1 as its panel slides in.
            gsap.utils.toArray('[data-panel]', track).forEach((panel) => {
                const img = panel.querySelector('[data-gallery-img]');
                if (!img) return;
                gsap.fromTo(img, { scale: 1.1 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: scroll, start: 'left right', end: 'left 35%', scrub: true } });
            });
        }, root);

        const refresh = () => ScrollTrigger.refresh();
        ScrollTrigger.sort();
        refresh();
        if (document.readyState !== 'complete') window.addEventListener('load', refresh, { once: true });

        return () => {
            window.removeEventListener('load', refresh);
            ctx.revert();
        };
    }, [horizontal]);

    return (
        <section ref={root} id="projects" className="section" aria-labelledby="projects-title">
            <div className="container-x">
                <SectionHeader
                    id="projects-title"
                    number="03"
                    eyebrow="Selected Work"
                    title="Work that ships"
                    subtitle="Real systems in daily use: workflow platforms for university offices, healthcare booking, and AI-powered mobile apps."
                />
            </div>

            <div ref={pinRef} className={horizontal ? 'relative flex h-screen flex-col justify-center gap-8 overflow-hidden' : ''}>
                <div
                    ref={trackRef}
                    className={horizontal ? 'flex w-max items-stretch gap-8' : 'container-x grid gap-8 md:grid-cols-2'}
                    style={horizontal ? { paddingInline: 'max(2rem, calc((100vw - 80rem) / 2 + 2rem))' } : undefined}
                >
                    {featured.map((project, i) => (
                        <Panel key={project.name} project={project} index={i} horizontal={horizontal} onOpen={openCase} />
                    ))}

                </div>

                {horizontal && (
                    <div aria-hidden="true" className="container-x flex items-center gap-6 font-mono text-xs tracking-[0.2em] text-muted">
                        <span>
                            <span ref={counterRef} className="text-gold-text">
                                01
                            </span>{' '}
                            / {pad(featured.length)}
                        </span>
                        <span className="relative h-px flex-1 bg-line">
                            <span ref={barRef} className="absolute inset-0 origin-left bg-gold" style={{ transform: 'scaleX(0)' }} />
                        </span>
                        <span>SCROLL</span>
                    </div>
                )}
            </div>

            <div className="container-x mt-12">
                <SeeMoreLink href="/projects" eyebrow={`${projects.length} projects in the archive`} label="See all projects" />
            </div>

            <CaseStudyModal
                project={caseProject}
                open={caseOpen}
                onClose={() => setCaseOpen(false)}
                index={caseIndex >= 0 ? caseIndex : undefined}
                total={featured.length}
                prevProject={caseIndex >= 0 ? featured[(caseIndex - 1 + featured.length) % featured.length] : undefined}
                nextProject={caseIndex >= 0 ? featured[(caseIndex + 1) % featured.length] : undefined}
                onPrev={() => step(-1)}
                onNext={() => step(1)}
            />
        </section>
    );
}
