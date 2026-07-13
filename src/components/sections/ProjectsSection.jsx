'use client';

import { useEffect, useRef } from 'react';
import SectionTitle from '@/components/ui/SectionTitle';
import ProjectCard from '@/components/ui/ProjectCard';
import { revealOnScroll } from '@/lib/gsap';
import { projects } from '@/lib/projects';
import Link from 'next/link';

export default function ProjectsSection() {
    const section = useRef(null);
    const cardNodes = useRef([]);
    const trigger = useRef(null);

    const featuredProjects = projects.filter((project) => project.featured).slice(0, 3);

    useEffect(() => {
        if (!section.current) return;
        trigger.current = revealOnScroll(section.current, cardNodes.current, { animation: { stagger: 0.14, clearProps: 'transform' } });

        return () => {
            if (trigger.current) trigger.current.kill();
        };
    }, []);

    return (
        <section id="projects" className="section-wrap relative isolate overflow-hidden" ref={section}>
            <div className="section-grid-zoom" aria-hidden="true"></div>

            <div className="relative z-10 mx-auto w-full max-w-6xl px-6">
                <SectionTitle number="03" title="Featured Projects" subtitle="A Focused Selection of Three Projects. Visit the Projects Page to Explore the Full Portfolio." useSans={true} showNumber={false} />

                <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {featuredProjects.map((project, i) => (
                        <div key={i} className="h-full" ref={(n) => { cardNodes.current[i] = n; }}>
                            <ProjectCard
                                index={i + 1}
                                name={project.name}
                                description={project.description}
                                image={project.image}
                                tags={project.tags}
                                role={project.role}
                                features={project.features}
                                outcome={project.outcome}
                            />
                        </div>
                    ))}
                </div>

                <div className="mt-10 flex justify-center">
                    <Link href="/projects" className="rounded-full bg-[var(--color-warm)] px-7 py-3 text-sm font-semibold text-[var(--color-bg)] transition hover:brightness-110">
                        View All Projects
                    </Link>
                </div>
            </div>
        </section>
    );
}
