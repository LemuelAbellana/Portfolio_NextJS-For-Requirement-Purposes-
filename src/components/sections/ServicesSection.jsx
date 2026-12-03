'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, Plus } from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';
import Tag from '@/components/ui/Tag';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { process, processIntro, services, servicesIntro } from '@/data/services';

// Scroll to the contact form and pre-select this service in its dropdown.
// ContactSection listens for the 'select-service' event.
function discuss(title) {
    window.dispatchEvent(new CustomEvent('select-service', { detail: title }));
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const pad = (n) => String(n).padStart(2, '0');

// ---- "The playbook": the process drawn as a play on a half court (viewBox 1200×440). ----
// Half-court line on the left, basket on the right. Geometry is tuned for 3 steps;
// node x positions sit over the three label columns below (1/6, 1/2, 5/6).
const COURT = [
    'M10 10H1190V430H10Z', // sidelines, baseline, half-court line
    'M10 150A70 70 0 0 1 10 290', // centre circle (half)
    'M10 198A22 22 0 0 1 10 242', // inner centre circle
    'M1190 150H990V290H1190', // key
    'M990 150A70 70 0 0 0 990 290', // free-throw circle
    'M1190 40H1040A203.5 203.5 0 0 0 1040 400H1190', // three-point line
    'M1160 190V250', // backboard
    'M1145 220H1160', // rim neck
];
const HOOP = { cx: 1135, cy: 220, r: 10 };
const NODES = [
    { x: 200, y: 300 },
    { x: 600, y: 120 },
    { x: 1000, y: 330 },
];
// Cuts between steps (solid) end at the next node's edge, with an arrowhead.
const CUTS = [
    { d: 'M228 300C340 300 420 120 566 120', arrow: 'M553 110L567 120L553 130' },
    { d: 'M628 120C780 120 820 330 966 330', arrow: 'M953 320L967 330L953 340' },
];
// Final "shot" from the last step into the basket (dashed, revealed through a mask).
const SHOT = { d: 'M1020 310Q1072 226 1118 221', arrow: 'M1106 212L1120 221L1107 230' };
const showCourt = process.length === NODES.length;

function Playbook() {
    return (
        <div data-playbook className="mt-24 lg:mt-32">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
                <div>
                    <p className="font-mono text-xs uppercase tracking-[0.28em] text-gold-text">{processIntro.eyebrow}</p>
                    <h3 className="mt-3 font-display text-4xl uppercase leading-none text-text md:text-5xl">{processIntro.title}</h3>
                </div>
                <p className="max-w-xs text-sm text-muted">{processIntro.note}</p>
            </div>

            {showCourt && (
                <svg data-court-svg viewBox="0 0 1200 440" className="hidden h-auto w-full md:block" aria-hidden="true" focusable="false">
                    <defs>
                        <mask id="playbook-shot" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="440">
                            <path data-shot-mask d={SHOT.d} fill="none" stroke="white" strokeWidth="12" strokeLinecap="round" />
                        </mask>
                    </defs>

                    {/* Court lines */}
                    <g fill="none" strokeWidth="2" className="stroke-muted/35">
                        {COURT.map((d) => (
                            <path key={d} data-court d={d} />
                        ))}
                        <circle data-court cx={HOOP.cx} cy={HOOP.cy} r={HOOP.r} />
                    </g>

                    {/* Route */}
                    <g fill="none" strokeLinecap="round" strokeLinejoin="round" className="stroke-gold-text">
                        {CUTS.map((cut, i) => (
                            <g key={cut.d}>
                                <path data-cut={i} d={cut.d} strokeWidth="3.5" />
                                <path data-arrow={i} d={cut.arrow} strokeWidth="3.5" />
                            </g>
                        ))}
                        <path d={SHOT.d} strokeWidth="3.5" strokeDasharray="10 10" mask="url(#playbook-shot)" />
                        <path data-arrow="shot" d={SHOT.arrow} strokeWidth="3.5" />
                    </g>
                    {/* Basket lights up when the shot lands */}
                    <circle data-hoop cx={HOOP.cx} cy={HOOP.cy} r={HOOP.r} strokeWidth="4" className="fill-gold stroke-gold-text" />

                    {/* Step spots: dashed ghost underneath, gold disc on top */}
                    {NODES.map((n, i) => (
                        <g key={i}>
                            <circle cx={n.x} cy={n.y} r="28" fill="none" strokeWidth="2" strokeDasharray="5 6" className="stroke-muted/50" />
                            <g data-node>
                                <circle cx={n.x} cy={n.y} r="28" strokeWidth="6" className="fill-gold stroke-bg" />
                                <text x={n.x} y={n.y} dy="0.36em" textAnchor="middle" fontSize="26" className="fill-on-gold font-display">
                                    {process[i].step}
                                </text>
                            </g>
                        </g>
                    ))}
                </svg>
            )}

            <ol className={`relative grid gap-10 ${showCourt ? 'md:mt-8 md:grid-cols-3 md:gap-8' : ''}`}>
                {/* Vertical route (mobile, or whenever the court can't be drawn) */}
                <span aria-hidden="true" className={`absolute bottom-2 left-5 top-5 w-px bg-line ${showCourt ? 'md:hidden' : ''}`} />
                <span
                    aria-hidden="true"
                    data-process-rail
                    className={`absolute bottom-2 left-[19px] top-5 w-0.5 origin-top bg-gold ${showCourt ? 'md:hidden' : ''}`}
                />
                {process.map((item) => (
                    <li key={item.step} className={`relative pl-16 ${showCourt ? 'md:px-4 md:text-center' : ''}`}>
                        <span
                            aria-hidden="true"
                            className={`absolute left-0 top-0 grid h-10 w-10 place-items-center rounded-full bg-gold font-display text-lg text-on-gold ring-4 ring-bg ${showCourt ? 'md:hidden' : ''}`}
                        >
                            {item.step}
                        </span>
                        <p className={`pt-2.5 font-mono text-xs tracking-[0.2em] text-muted ${showCourt ? 'md:pt-0' : ''}`}>STEP {item.step}</p>
                        <h4 className="mt-2 font-display text-3xl uppercase leading-none text-text md:text-4xl">{item.title}</h4>
                        <p className={`mt-3 max-w-sm text-muted ${showCourt ? 'md:mx-auto' : ''}`}>{item.text}</p>
                    </li>
                ))}
            </ol>
        </div>
    );
}

/** Pitch, outcomes, stack, proof and CTA for one service (used in the lg panel and the mobile accordion). */
function ServiceDetail({ service }) {
    return (
        <div className="space-y-6">
            <p className="text-lg leading-relaxed text-text md:text-xl">{service.pitch}</p>
            <ul className="space-y-3">
                {service.outcomes.map((item) => (
                    <li key={item} className="flex gap-3 text-muted">
                        <Check className="mt-0.5 h-5 w-5 shrink-0 text-gold-text" aria-hidden="true" />
                        <span>{item}</span>
                    </li>
                ))}
            </ul>
            <ul className="flex flex-wrap gap-2" aria-label="Typical stack">
                {service.stack.map((tech) => (
                    <Tag key={tech} as="li">
                        {tech}
                    </Tag>
                ))}
            </ul>
            {service.proof && <p className="text-sm italic text-muted">{service.proof}</p>}
            <button
                type="button"
                onClick={() => discuss(service.title)}
                className="group inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-on-gold transition hover:brightness-110"
            >
                Discuss this project
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </button>
        </div>
    );
}

export default function ServicesSection() {
    const root = useRef(null);
    const panel = useRef(null);
    const [active, setActive] = useState(0);
    const [isDesktop, setIsDesktop] = useState(false);

    useEffect(() => {
        const mq = window.matchMedia('(min-width: 1024px)');
        const update = () => setIsDesktop(mq.matches);
        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, []);

    // Scroll entrances: rows stagger in; the playbook draws itself with scroll.
    useLayoutEffect(() => {
        if (prefersReducedMotion()) return;
        const ctx = gsap.context(() => {
            gsap.fromTo(
                '[data-service-row]',
                { y: 40, autoAlpha: 0 },
                { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', stagger: 0.08, clearProps: 'transform', scrollTrigger: { trigger: '[data-service-list]', start: 'top 80%', once: true } }
            );
        }, root);

        const mm = gsap.matchMedia(root);
        // Mobile (or no court): the vertical route fills as you scroll.
        mm.add(showCourt ? '(max-width: 767px)' : 'all', () => {
            gsap.fromTo(
                '[data-process-rail]',
                { scaleY: 0 },
                { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '[data-playbook] ol', start: 'top 75%', end: 'bottom 60%', scrub: true } }
            );
        });
        if (showCourt) {
            // md+: court lines draw once, then the play is scrubbed step by step.
            mm.add('(min-width: 768px)', () => {
                const svg = '[data-court-svg]';
                gsap.fromTo(
                    '[data-court]',
                    { drawSVG: '0%' },
                    { drawSVG: '100%', duration: 1.4, ease: 'power2.inOut', stagger: 0.06, scrollTrigger: { trigger: svg, start: 'top 85%', once: true } }
                );

                const draw = (target, duration = 1) => [target, { drawSVG: '0%' }, { drawSVG: '100%', duration, ease: 'none' }];
                const pop = { scale: 0, transformOrigin: '50% 50%' };
                const nodes = gsap.utils.toArray('[data-node]');
                const tl = gsap.timeline({ scrollTrigger: { trigger: svg, start: 'top 75%', end: 'bottom 45%', scrub: 0.6 } });
                tl.from(nodes[0], { ...pop, duration: 0.4, ease: 'back.out(2)' })
                    .fromTo(...draw('[data-cut="0"]'))
                    .fromTo(...draw('[data-arrow="0"]', 0.15))
                    .from(nodes[1], { ...pop, duration: 0.4, ease: 'back.out(2)' })
                    .fromTo(...draw('[data-cut="1"]'))
                    .fromTo(...draw('[data-arrow="1"]', 0.15))
                    .from(nodes[2], { ...pop, duration: 0.4, ease: 'back.out(2)' })
                    .fromTo(...draw('[data-shot-mask]', 0.6))
                    .fromTo(...draw('[data-arrow="shot"]', 0.15))
                    .from('[data-hoop]', { autoAlpha: 0, scale: 1.8, transformOrigin: '50% 50%', duration: 0.3, ease: 'power2.out' });
            });
        }
        return () => {
            mm.revert();
            ctx.revert();
        };
    }, []);

    // Short crossfade when the desktop panel switches service.
    useEffect(() => {
        if (!isDesktop || !panel.current || prefersReducedMotion()) return;
        const tween = gsap.fromTo(panel.current, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' });
        return () => tween.kill();
    }, [active, isDesktop]);

    const current = services[active ?? 0];
    const activate = (i) => isDesktop && setActive(i);
    const toggle = (i) => setActive((prev) => (isDesktop ? i : prev === i ? null : i));

    return (
        <section ref={root} id="services" className="section" aria-labelledby="services-title">
            <div className="container-x">
                <SectionHeader id="services-title" number="02" eyebrow={servicesIntro.eyebrow} title={servicesIntro.title} subtitle={servicesIntro.subtitle} />

                <div className="grid gap-12 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
                    {/* Service index */}
                    <ul data-service-list className="border-t border-line">
                        {services.map((service, i) => {
                            const open = active === i;
                            return (
                                <li key={service.id} data-service-row className="relative border-b border-line">
                                    <h3>
                                        <button
                                            type="button"
                                            id={`service-tab-${service.id}`}
                                            aria-expanded={open}
                                            aria-controls={isDesktop ? 'service-detail' : `service-${service.id}`}
                                            onMouseEnter={() => activate(i)}
                                            onFocus={() => activate(i)}
                                            onClick={() => toggle(i)}
                                            className="group flex w-full items-center gap-5 py-6 text-left md:gap-8 lg:py-7"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className={`w-12 shrink-0 font-display text-3xl leading-none transition-colors md:w-16 md:text-4xl ${open ? 'text-gold-text' : 'text-outline'}`}
                                            >
                                                {pad(i + 1)}
                                            </span>
                                            <span
                                                className={`flex-1 font-display text-[clamp(1.75rem,4.2vw,3.5rem)] uppercase leading-[0.95] tracking-tight transition-[color,translate] duration-300 ${
                                                    open ? 'text-gold-text lg:translate-x-3' : 'text-text group-hover:text-gold-text'
                                                }`}
                                            >
                                                {service.title}
                                            </span>
                                            <ArrowUpRight
                                                aria-hidden="true"
                                                className={`hidden h-8 w-8 shrink-0 text-gold-text transition duration-300 lg:block ${open ? 'translate-x-0 opacity-100' : '-translate-x-3 opacity-0'}`}
                                            />
                                            <Plus aria-hidden="true" className={`h-6 w-6 shrink-0 text-gold-text transition-transform duration-300 lg:hidden ${open ? 'rotate-45' : ''}`} />
                                        </button>
                                    </h3>
                                    {/* Gold baseline that sweeps across the active row */}
                                    <span
                                        aria-hidden="true"
                                        className={`pointer-events-none absolute -bottom-px left-0 h-0.5 w-full origin-left bg-gold transition-transform duration-500 ease-out ${open ? 'scale-x-100' : 'scale-x-0'}`}
                                    />

                                    {/* Mobile accordion body */}
                                    <div
                                        id={`service-${service.id}`}
                                        role="region"
                                        aria-labelledby={`service-tab-${service.id}`}
                                        inert={!open}
                                        className={`grid transition-[grid-template-rows] duration-300 lg:hidden ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                                    >
                                        <div className="overflow-hidden">
                                            <div className="pb-8 md:pl-24">
                                                <ServiceDetail service={service} />
                                            </div>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>

                    {/* Desktop detail panel */}
                    <div className="hidden lg:block">
                        <div id="service-detail" role="region" aria-labelledby={`service-tab-${current.id}`} className="card sticky top-28 overflow-hidden">
                            <div className="trim" aria-hidden="true" />
                            <div ref={panel} className="p-8 xl:p-10">
                                <p className="mb-6 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] text-gold-text">
                                    <span>{pad((active ?? 0) + 1)}</span>
                                    <span className="h-px w-8 bg-line" aria-hidden="true" />
                                    <span className="text-muted">{current.title}</span>
                                </p>
                                <ServiceDetail service={current} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* How we'll work */}
                <Playbook />

                {/* CTA band */}
                <div className="relative mt-20 overflow-hidden rounded-3xl bg-gold px-6 py-12 text-on-gold md:px-12 md:py-16 lg:mt-28">
                    <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
                        <div>
                            <p className="font-mono text-xs uppercase tracking-[0.28em] opacity-80">Let&apos;s talk</p>
                            <h3 className="mt-3 font-display text-[clamp(2.5rem,6vw,5rem)] uppercase leading-[0.9] tracking-tight">Have a project in mind?</h3>
                            <p className="mt-4 max-w-lg font-medium opacity-80">Tell me what you need. I&apos;ll reply with next steps, a rough timeline and an honest estimate.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => discuss('')}
                            className="group inline-flex min-h-13 shrink-0 items-center gap-2 rounded-full bg-on-gold px-7 text-base font-semibold text-gold transition hover:-translate-y-0.5 focus-visible:outline-on-gold!"
                        >
                            Start a project
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
