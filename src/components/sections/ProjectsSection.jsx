'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import SeeMoreLink from '@/components/ui/SeeMoreLink';
import CaseStudyModal from '@/components/ui/CaseStudyModal';
import { FollowChip, ProjectLinks, ProjectMedia, pad, useFollowChip } from '@/components/ui/ProjectCard';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { sound } from '@/lib/sound';
import { projects } from '@/data/projects';

const featured = projects.filter((p) => p.featured);
const GALLERY_QUERY = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)';
const TITLE_LINES = [['Work', 'that'], ['ships']];
// Running strip: the real stack and topics of the featured work (nothing invented).
const STRIP = [...new Set(featured.flatMap((p) => p.tags))];
// Covers whose headline sits at the left edge of the screenshot (it was cut off in the stacked cards).
const COVER_FOCUS = { 'dost.webp': 'object-left' };

/** Image trigger: frame → parallax layer (wider than the frame, rail only) → image (hover zoom). */
function Media({ project, onOpen, horizontal }) {
    const { chipRef, handlers } = useFollowChip();
    return (
        <button
            type="button"
            data-frame
            {...handlers}
            onClick={() => onOpen(project)}
            aria-haspopup="dialog"
            aria-label={`View project: ${project.name}`}
            className={`rise group/media relative block w-full cursor-pointer overflow-hidden rounded-2xl border border-line bg-elev focus-visible:outline-none! after:pointer-events-none after:absolute after:inset-0 after:z-10 after:rounded-2xl focus-visible:after:shadow-[inset_0_0_0_3px_var(--ring)] ${
                horizontal ? 'h-[min(60vh,580px)]' : 'aspect-video'
            }`}
        >
            <span data-parallax className={`absolute block ${horizontal ? '-inset-x-[8%] inset-y-0' : 'inset-0'}`}>
                <ProjectMedia
                    project={project}
                    alt=""
                    initialsClassName="text-[clamp(5rem,12vw,10rem)]"
                    className={`transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/media:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover/media:scale-100 ${
                        (!horizontal && COVER_FOCUS[project.image]) || ''
                    }`}
                />
            </span>
            <FollowChip ref={chipRef} />
        </button>
    );
}

function Panel({ project, index, horizontal, onOpen }) {
    const titleId = `project-title-${index}`;
    return (
        <article
            data-panel
            aria-labelledby={titleId}
            className={
                horizontal
                    ? 'grid w-[min(84vw,1120px)] shrink-0 grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] items-stretch gap-10 xl:gap-14'
                    : 'grid gap-4 md:grid-cols-12 md:items-center md:gap-10'
            }
        >
            {/* On the rail this box is the mask of the wipe: the frame slides in under it. */}
            <div className={horizontal ? 'min-w-0 overflow-hidden rounded-2xl' : `min-w-0 md:col-span-7 ${index % 2 ? 'md:order-2' : ''}`}>
                <Media project={project} onOpen={onOpen} horizontal={horizontal} />
            </div>

            <div className={`flex min-w-0 flex-col ${horizontal ? '' : 'md:col-span-5'}`}>
                <div className="flex items-end justify-between gap-4 border-b border-line pb-3">
                    <span aria-hidden="true" className="block overflow-hidden pt-[0.08em]">
                        <span data-index className="text-outline block font-display text-[clamp(3.5rem,7vw,6.5rem)] leading-[0.95]">
                            {pad(index + 1)}
                        </span>
                    </span>
                    <span aria-hidden="true" className="pb-2 font-mono text-xs tracking-[0.2em] text-muted">
                        / {pad(featured.length)}
                    </span>
                </div>

                <p data-reveal className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-[0.16em] lg:text-[0.7rem] lg:tracking-[0.22em]">
                    <span className="text-purple-text">{project.category}</span>
                    <span aria-hidden="true" className="h-px w-5 bg-line" />
                    <span className="text-gold-text">{project.role}</span>
                </p>

                <h3 id={titleId} className="mt-1 overflow-hidden py-2 lg:mt-3 lg:pt-[0.06em] lg:pb-[0.04em]">
                    {/* Extra pointer/touch target only; the image and "View project" are the keyboard stops. */}
                    <span data-title onClick={() => onOpen(project)} className="block cursor-pointer font-display text-[clamp(1.9rem,2.6vw,2.9rem)] uppercase leading-[0.95] tracking-tight text-text">
                        {project.name}
                    </span>
                </h3>

                <p data-reveal className="mt-1 line-clamp-3 lg:mt-3 max-w-xl text-muted">
                    {project.description}
                </p>

                <ul data-reveal className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-[0.08em] text-muted lg:mt-4 lg:text-[0.68rem] lg:tracking-[0.12em]" aria-label="Technologies and topics">
                    {project.tags.map((tag, i) => (
                        <li key={tag} className="flex items-center gap-3">
                            {i > 0 && <span aria-hidden="true" className="h-1 w-1 rounded-full bg-purple-bright/60" />}
                            {tag}
                        </li>
                    ))}
                </ul>

                <div data-reveal className={`flex flex-wrap gap-2 pt-5 lg:pt-6 ${horizontal ? 'mt-auto' : ''}`}>
                    <button
                        type="button"
                        onClick={() => onOpen(project)}
                        aria-haspopup="dialog"
                        className="group/cta inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-on-gold transition hover:brightness-110"
                    >
                        View project
                        <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover/cta:rotate-45 motion-reduce:transition-none" aria-hidden="true" />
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
    const headRef = useRef(null);
    const stripRef = useRef(null);
    const pinRef = useRef(null);
    const stageRef = useRef(null);
    const trackRef = useRef(null);
    const counterRef = useRef(null);
    const nameRef = useRef(null);
    const barRef = useRef(null);
    const railST = useRef(null);
    const [horizontal, setHorizontal] = useState(false);
    const landing = useRef(null);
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

    // Switch to the pinned horizontal rail only on large screens without reduced motion.
    useEffect(() => {
        // Opened at a section further down (/#contact)? Remember it: the rail and the journey stage are
        // about to add a lot of height above it.
        const target = window.matchMedia(GALLERY_QUERY).matches && document.getElementById(window.location.hash.slice(1));
        if (target && Math.abs(target.getBoundingClientRect().top) < 200) landing.current = target;
        const mm = gsap.matchMedia();
        mm.add(GALLERY_QUERY, () => {
            setHorizontal(true);
            return () => setHorizontal(false);
        });
        return () => mm.revert();
    }, []);

    // All motion is scrubbed (reverses on scroll-back) and nothing moves on its own.
    // The section enters on a clean page bg (the laptop bridge lands on it), so there is no
    // frame/veil: the heading rises through word masks, and each project is "developed" in turn:
    // a wipe opens the frame while the image drifts slower than it (parallax), then the index and title rise through their masks. Phones, tablets: .rise. Reduced motion: static.
    useEffect(() => {
        const el = root.current;
        const mm = gsap.matchMedia(el);
        mm.add('(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)', () => {
            // Phones and tablets: only the tag strip is scripted, the rows use .rise (globals.css).
            gsap.fromTo('[data-strip]', { xPercent: -2 }, { xPercent: -22, ease: 'none', scrollTrigger: { trigger: stripRef.current, start: 'top bottom', end: 'bottom top', scrub: 0.5 } });
        });
        mm.add(GALLERY_QUERY, () => {
            if (!horizontal) return; // re-runs once the rail has rendered
            const q = gsap.utils.selector(el);
            const panels = q('[data-panel]');

            // 1. Heading: letters rise through their word masks, the rule draws, the copy settles.
            gsap.timeline({ defaults: { ease: 'power3.out' }, scrollTrigger: { trigger: headRef.current, start: 'top 88%', end: 'top 30%', scrub: 0.8 } })
                .fromTo(q('[data-head-meta]'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 }, 0)
                .fromTo(
                    q('[data-char]'),
                    { yPercent: 115, rotate: 8, transformOrigin: '0% 100%' },
                    { yPercent: 0, rotate: 0, duration: 0.6, stagger: 0.035 },
                    0.05
                )
                .fromTo(q('[data-head-rule]'), { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: 'power2.inOut' }, 0.2)
                .fromTo(q('[data-head-sub]'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.1 }, 0.35);

            // 2. Tag strip: slides with the scroll (no autoplay), opposite to the reading direction.
            const strip = q('[data-strip]')[0];
            gsap.fromTo(strip, { xPercent: -2 }, { xPercent: -22, ease: 'none', scrollTrigger: { trigger: stripRef.current, start: 'top bottom', end: 'bottom top', scrub: 0.5 } });

            // 3. Scroll-velocity skew (strip + rail panels): leans into fast scrolls, settles to 0° at rest.
            // The whole track leans at once: same picture as leaning each panel, without redrawing them.
            const skewTargets = [strip, trackRef.current];
            const setSkew = gsap.quickSetter(skewTargets, 'skewX', 'deg');
            const clampSkew = gsap.utils.clamp(-3, 3);
            const lean = { skew: 0 };
            ScrollTrigger.create({
                trigger: el,
                start: 'top bottom',
                end: 'bottom top',
                onUpdate: (self) => {
                    const s = clampSkew(self.getVelocity() / 600);
                    if (Math.abs(s) <= Math.abs(lean.skew)) return;
                    lean.skew = s;
                    gsap.to(lean, { skew: 0, duration: 0.8, ease: 'power3', overwrite: true, onUpdate: () => setSkew(lean.skew) });
                },
            });

            const reveal = (panel, scrollTrigger) => {
                const frame = panel.querySelector('[data-frame]');
                const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, scrollTrigger });
                // Left → right wipe made of two opposite slides: the frame moves in, its picture stays put.
                tl.fromTo(frame, { xPercent: -100 }, { xPercent: 0, duration: 1, ease: 'power2.inOut' }, 0).fromTo(
                    panel.querySelector('[data-parallax]'),
                    { x: () => frame.offsetWidth },
                    { x: 0, duration: 1, ease: 'power2.inOut' },
                    0
                );
                tl.fromTo(panel.querySelector('[data-index]'), { yPercent: 105 }, { yPercent: 0, duration: 0.6 }, 0.25).fromTo(
                    panel.querySelector('[data-title]'),
                    { yPercent: 105 },
                    { yPercent: 0, duration: 0.6 },
                    0.35
                );
                tl.fromTo(panel.querySelectorAll('[data-reveal]'), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.08 }, 0.45);
            };

            // 4a. Pinned horizontal rail (lg). One linear timeline drives the track and every
            // panel's inner parallax, so it doubles as the containerAnimation for the reveals.
            const track = trackRef.current;
            const vw = () => document.documentElement.clientWidth;
            const distance = () => Math.max(0, track.scrollWidth - vw());
            let lastPanel = -1;

            const rail = gsap.timeline({
                scrollTrigger: {
                    trigger: pinRef.current,
                    start: 'top top',
                    end: () => `+=${distance()}`,
                    pin: true,
                    // Created after the first render and sits ABOVE JourneySection (refreshPriority 1),
                    // so refresh it first or everything below miscalculates the pin spacing.
                    refreshPriority: 2,
                    scrub: 0.6,
                    invalidateOnRefresh: true,
                    onUpdate: (self) => {
                        gsap.set(barRef.current, { scaleX: self.progress });
                        const i = Math.min(featured.length - 1, Math.floor(self.progress * featured.length));
                        if (i === lastPanel) return;
                        if (counterRef.current) counterRef.current.textContent = pad(i + 1);
                        if (nameRef.current) nameRef.current.textContent = featured[i].name;
                        // Soft swoosh each time a new project slides into place (not on every scroll tick).
                        if (lastPanel !== -1) sound.slide(i > lastPanel ? 1 : -1);
                        lastPanel = i;
                    },
                },
            });
            railST.current = rail.scrollTrigger;
            rail.to(track, { x: () => -distance(), ease: 'none', duration: 1 }, 0);

            panels.forEach((panel) => {
                // Parallax is linear in rail progress p: -6% as the panel enters on the right, +6% as it
                // leaves on the left (the image trails its frame). Values outside that window only occur
                // while the panel is offscreen. Re-measured on every refresh.
                const at = (p) => {
                    const D = distance();
                    if (D < 1) return 0;
                    const p0 = (panel.offsetLeft - vw()) / D;
                    const p1 = (panel.offsetLeft + panel.offsetWidth) / D;
                    return -6 + (12 * (p - p0)) / (p1 - p0);
                };
                rail.fromTo(panel.querySelector('[data-parallax]'), { xPercent: () => at(0) }, { xPercent: () => at(1), ease: 'none', duration: 1 }, 0);
            });

            // Panels already on screen when the rail pins are developed by the vertical approach,
            // left → right; the rest as they slide in from the right.
            let k = 0;
            panels.forEach((panel) => {
                let scrollTrigger;
                if (panel.offsetLeft < vw()) {
                    scrollTrigger = { trigger: pinRef.current, start: `top ${85 - k * 12}%`, end: `top ${Math.max(0, 20 - k * 12)}%`, scrub: 0.8, invalidateOnRefresh: true };
                    k += 1;
                } else {
                    scrollTrigger = { trigger: panel, containerAnimation: rail, start: 'left 90%', end: 'left 35%', scrub: 0.8, invalidateOnRefresh: true };
                }
                reveal(panel, scrollTrigger);
            });

            // 5. Exit: once the work has scrolled mostly past, it dims back into the page.
            // Opacity only, so no trigger measurement is ever affected.
            gsap.fromTo(
                stageRef.current,
                { opacity: 1 },
                { opacity: 0.25, ease: 'power1.in', scrollTrigger: { trigger: el, start: 'bottom 70%', end: 'bottom 10%', scrub: 0.8 } }
            );

            return () => {
                gsap.killTweensOf(lean);
                gsap.set(skewTargets, { clearProps: 'transform' });
                railST.current = null;
            };
        });

        // ScrollTrigger refreshes itself again on window load.
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
        if (horizontal) {
            landing.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
            landing.current = null;
        }

        return () => mm.revert();
    }, [horizontal]);

    // Keyboard on the rail: focus can't scroll the clipped track itself, so bring the focused
    // project into view by scrolling the page to the matching point of the pinned scroll.
    const onRailFocus = (e) => {
        const st = railST.current;
        const pin = pinRef.current;
        if (!st || !pin) return;
        pin.scrollLeft = 0;
        requestAnimationFrame(() => (pin.scrollLeft = 0)); // in case the browser's focus scroll lands after the event
        const panel = e.target.closest('[data-panel]');
        // Keyboard only (a mouse click must never move the page), and only if the project isn't fully visible.
        if (!panel || !e.target.matches(':focus-visible')) return;
        const vw = document.documentElement.clientWidth;
        const r = panel.getBoundingClientRect();
        if (r.left >= 0 && r.right <= vw) return;
        const D = Math.max(1, trackRef.current.scrollWidth - vw);
        const x = gsap.utils.clamp(0, D, panel.offsetLeft - (vw - panel.offsetWidth) / 2);
        const y = st.start + (x / D) * (st.end - st.start);
        if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
    };

    return (
        <section ref={root} id="projects" className="section" aria-labelledby="projects-title">
            <header ref={headRef} className="container-x">
                <div data-head-meta className="flex items-center gap-4">
                    <span aria-hidden="true" className="text-outline font-display text-5xl leading-none md:text-6xl">
                        03
                    </span>
                    <span className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] text-gold-text">
                        <span aria-hidden="true" className="h-3.5 w-[3px] rounded-full bg-purple-bright" />
                        Selected Work
                    </span>
                </div>

                <h2
                    id="projects-title"
                    aria-label="Work that ships"
                    className="mt-5 font-display text-[clamp(3.5rem,12vw,10.5rem)] uppercase leading-[0.86] tracking-tight text-text"
                >
                    {TITLE_LINES.map((line, l) => (
                        <span key={l} aria-hidden="true" className={`block ${l ? 'text-gold-text' : ''}`}>
                            {line.map((word, w) => (
                                <Fragment key={word}>
                                    <span className="inline-block overflow-hidden pt-[0.08em] pb-[0.02em] align-bottom">
                                        {[...word].map((ch, i) => (
                                            <span key={i} data-char className="inline-block">
                                                {ch}
                                            </span>
                                        ))}
                                    </span>
                                    {w < line.length - 1 ? ' ' : null}
                                </Fragment>
                            ))}
                        </span>
                    ))}
                </h2>

                <span data-head-rule aria-hidden="true" className="mt-8 block h-px w-full origin-left bg-linear-to-r from-gold via-purple-bright to-transparent" />

                <div className="mt-6 gap-10 md:flex md:items-start md:justify-between">
                    <p data-head-sub className="max-w-2xl text-base text-muted md:text-lg">
                        Real systems in daily use: workflow platforms for university offices, a research-backed chatbot, community websites, and AI-powered mobile apps.
                    </p>
                    <p data-head-sub className="mt-4 shrink-0 font-mono text-xs uppercase tracking-[0.22em] text-muted md:mt-1">
                        <span className="text-gold-text">{pad(featured.length)}</span> featured · {projects.length} in the archive
                    </p>
                </div>
            </header>

            {/* Tag strip: decorative (every tag is also listed on its project). Moves only with scroll. */}
            <div ref={stripRef} aria-hidden="true" className="mt-10 mb-10 overflow-hidden border-y border-line py-4 md:mt-16 md:mb-20 md:py-6">
                <div data-strip className="flex w-max will-change-transform items-center gap-6 whitespace-nowrap font-display text-[clamp(1.5rem,3.4vw,3rem)] uppercase leading-none md:gap-10">
                    {[0, 1, 2].map((r) =>
                        STRIP.map((tag, i) => (
                            <Fragment key={`${r}-${tag}`}>
                                <span className={i % 2 ? 'text-outline' : 'text-text'}>{tag}</span>
                                <span className="h-2 w-2 shrink-0 rounded-full bg-purple-bright md:h-2.5 md:w-2.5" />
                            </Fragment>
                        ))
                    )}
                </div>
            </div>

            <div ref={pinRef} onFocus={onRailFocus} className={horizontal ? 'relative flex h-screen flex-col justify-center overflow-hidden' : ''}>
                {/* Stage: takes the exit fade; the pin target itself is never animated. */}
                <div ref={stageRef} className={horizontal ? 'flex w-full flex-col gap-10' : 'container-x'}>
                    <div
                        ref={trackRef}
                        className={horizontal ? 'flex w-max items-stretch gap-[6vw] will-change-transform' : 'flex flex-col gap-14 md:gap-24'}
                        style={horizontal ? { paddingInline: 'max(2rem, calc((100vw - 80rem) / 2 + 2rem))' } : undefined}
                    >
                        {featured.map((project, i) => (
                            <Panel key={project.name} project={project} index={i} horizontal={horizontal} onOpen={openCase} />
                        ))}
                    </div>

                    {horizontal && (
                        <div aria-hidden="true" className="container-x flex items-center gap-6 font-mono text-xs uppercase tracking-[0.2em] text-muted">
                            <span className="shrink-0">
                                <span ref={counterRef} className="text-gold-text">
                                    01
                                </span>{' '}
                                / {pad(featured.length)}
                            </span>
                            <span className="relative h-0.5 flex-1 overflow-hidden rounded-full bg-line">
                                <span ref={barRef} className="absolute inset-0 origin-left bg-linear-to-r from-gold to-purple-bright" style={{ transform: 'scaleX(0)' }} />
                            </span>
                            <span ref={nameRef} className="max-w-[40%] shrink-0 truncate text-text">
                                {featured[0]?.name}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* On the pinned rail the stage is vertically centred in a 100vh box, which leaves empty space
                below it; pull the CTA up so it sits ~64px under the rail (panel = min(60vh, 580px)). */}
            <div
                className="container-x mt-12 md:mt-20"
                style={horizontal ? { marginTop: 'min(calc(92px - 20vh), calc(382px - 50vh))' } : undefined}
            >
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
