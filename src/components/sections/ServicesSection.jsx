'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';
import Logo from '@/components/ui/Logo';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { process, processIntro, services, servicesIntro } from '@/data/services';

// Scroll to the contact form and pre-select this service in its dropdown.
// ContactSection listens for the 'select-service' event.
function discuss(title) {
    window.dispatchEvent(new CustomEvent('select-service', { detail: title }));
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const pad = (n) => String(n).padStart(2, '0');


// ---- "The playbook": the process drawn as a play on a full hardwood court. ----
// Regulation 94×50 ft at 12 units/ft (1128×600) inside a 36-unit apron → viewBox 1200×672.
// Court spans x 36–1164, y 36–636; centre (600, 336); baskets at x 99 / 1101.
// Node x positions sit over the three label columns below (1/6, 1/2, 5/6). Tuned for 3 steps.
const VB = { w: 1200, h: 672 };
const laneTicks = (base, dir) =>
    [84, 96, 132, 168].map((ft) => `M${base + dir * ft} 240V232M${base + dir * ft} 432V440`).join('');
const COURT = [
    'M36 36H1164V636H36Z', // sidelines + baselines
    'M600 36V264M600 408V636', // half-court line (broken by the monogram)
    'M372 36V18M372 636V654M828 36V18M828 636V654', // substitution marks
    // left end
    'M36 240H264V432H36', // lane
    'M264 264A72 72 0 0 1 264 408', // free-throw circle (court side)
    'M36 72H206.4A285 285 0 0 1 206.4 600H36', // three-point line with corners
    'M84 288H99A48 48 0 0 1 99 384H84', // restricted area
    laneTicks(36, 1),
    // right end
    'M1164 240H936V432H1164',
    'M936 264A72 72 0 0 0 936 408',
    'M1164 72H993.6A285 285 0 0 0 993.6 600H1164',
    'M1116 288H1101A48 48 0 0 0 1101 384H1116',
    laneTicks(1164, -1),
];
// Free-throw circle halves inside the lane (dashed, so they fade in instead of drawing).
const COURT_DASHED = ['M264 264A72 72 0 0 0 264 408', 'M936 264A72 72 0 0 1 936 408'];
const KEYS = ['M36 240H264V432H36Z', 'M1164 240H936V432H1164Z'];
const BASKETS = [
    { board: 'M84 300V372', neck: 'M84 336H90', rim: { cx: 99, cy: 336 } },
    { board: 'M1116 300V372', neck: 'M1116 336H1110', rim: { cx: 1101, cy: 336 } },
];
const HOOP = { cx: 1101, cy: 336, r: 9 };
const NODES = [
    { x: 200, y: 486 },
    { x: 600, y: 168 },
    { x: 1000, y: 506 },
];
// Chevron arrowhead at `tip`, pointing away from `from` (the curve's last control point).
const arrow = ([x, y], [fx, fy], s = 15) => {
    const a = Math.atan2(y - fy, x - fx);
    const arm = (t) => `${(x + s * Math.cos(a + t)).toFixed(1)} ${(y + s * Math.sin(a + t)).toFixed(1)}`;
    return `M${arm(Math.PI * 0.8)}L${x} ${y}L${arm(-Math.PI * 0.8)}`;
};
// Cuts between steps (solid) end at the next node's edge, with an arrowhead.
const CUTS = [
    { d: 'M234 486C400 486 400 168 562 168', arrow: arrow([562, 168], [400, 168]) },
    { d: 'M638 168C800 168 800 506 962 506', arrow: arrow([962, 506], [800, 506]) },
];
// Final "shot" from the last step into the right basket (dashed, revealed through a mask).
const SHOT = { d: 'M1022 476Q1052 388 1090 344', arrow: arrow([1090, 344], [1052, 388]) };
// Wood planks for the floor pattern (360×60 tile): row y, tone, butt-joint x positions.
const PLANKS = [
    { y: 0, tone: 'a', joints: [60, 250] },
    { y: 15, tone: 'b', joints: [150, 330] },
    { y: 30, tone: 'c', joints: [20, 200] },
    { y: 45, tone: 'b', joints: [110, 290] },
];
// Artwork colours (wood is literal artwork; lines/paint come from the theme tokens).
// Light mode: gold apron + keys with purple lines and apron text; the centre ring stays purple in both
// themes so the logo's gold arrow doesn't blend into it.
const COURT_CSS = `
.pb-court{--pb-a:#352414;--pb-b:#2d1e10;--pb-c:#3a2816;--pb-seam:rgb(0 0 0/.5);--pb-grain:rgb(0 0 0/.28);--pb-tone:rgb(255 196 130/.05);--pb-vig:rgb(6 4 3/.85);--pb-apron:#150c1f;--pb-apron-text:var(--gold);--pb-line:var(--gold);--pb-paint:var(--purple);--pb-ring:var(--purple);--pb-route:var(--text);--pb-halo:rgb(0 0 0/.55)}
[data-theme='light'] .pb-court{--pb-a:#e2b679;--pb-b:#d8a96b;--pb-c:#e8c089;--pb-seam:rgb(110 66 20/.3);--pb-grain:rgb(120 72 24/.12);--pb-tone:rgb(255 255 255/.2);--pb-vig:rgb(110 62 20/.3);--pb-apron:var(--gold);--pb-apron-text:var(--purple);--pb-line:var(--purple);--pb-paint:var(--gold);--pb-route:var(--text);--pb-halo:rgb(255 248 235/.75)}
`;
const v = (name) => ({ fill: `var(--pb-${name})` });
const showCourt = process.length === NODES.length;

// Route paths, rendered twice: a soft halo underneath (keeps it readable over paint) and the line itself.
function Route({ halo }) {
    const w = halo ? 9 : 4;
    return (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: halo ? 'var(--pb-halo)' : 'var(--pb-route)' }}>
            {CUTS.map((cut, i) => (
                <g key={cut.d}>
                    <path data-cut={i} d={cut.d} strokeWidth={w} />
                    <path data-arrow={i} d={cut.arrow} strokeWidth={w} />
                </g>
            ))}
            <path d={SHOT.d} strokeWidth={w} strokeDasharray={halo ? undefined : '10 10'} mask="url(#pb-shot)" />
            <path data-arrow="shot" d={SHOT.arrow} strokeWidth={w} />
        </g>
    );
}

function Court() {
    return (
        <svg data-court-svg viewBox={`0 0 ${VB.w} ${VB.h}`} className="pb-court block h-auto w-full rounded-xl" aria-hidden="true" focusable="false">
            <style>{COURT_CSS}</style>
            <defs>
                <pattern id="pb-wood" patternUnits="userSpaceOnUse" x="36" y="36" width="360" height="60">
                    {PLANKS.map((p) => (
                        <rect key={p.y} y={p.y} width="360" height="15" style={v(p.tone)} />
                    ))}
                    <path
                        d={PLANKS.map((p) => `M0 ${p.y}H360${p.joints.map((x) => `M${x} ${p.y}v15`).join('')}`).join('')}
                        fill="none"
                        strokeWidth="1"
                        style={{ stroke: 'var(--pb-seam)' }}
                    />
                </pattern>
                {/* Fine grain along the boards, and slow tone shifts across them */}
                <linearGradient id="pb-grain" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="7.5" spreadMethod="repeat">
                    <stop offset="0" stopOpacity="0" style={{ stopColor: 'var(--pb-grain)' }} />
                    <stop offset="0.45" style={{ stopColor: 'var(--pb-grain)' }} />
                    <stop offset="0.6" stopOpacity="0" style={{ stopColor: 'var(--pb-grain)' }} />
                </linearGradient>
                <linearGradient id="pb-tone" gradientUnits="userSpaceOnUse" x1="36" y1="0" x2="456" y2="60" spreadMethod="reflect">
                    <stop offset="0" stopOpacity="0" style={{ stopColor: 'var(--pb-tone)' }} />
                    <stop offset="0.5" style={{ stopColor: 'var(--pb-tone)' }} />
                    <stop offset="1" stopOpacity="0" style={{ stopColor: 'var(--pb-tone)' }} />
                </linearGradient>
                <radialGradient id="pb-vig" cx="0.5" cy="0.5" r="0.72">
                    <stop offset="0.35" stopOpacity="0" style={{ stopColor: 'var(--pb-vig)' }} />
                    <stop offset="1" style={{ stopColor: 'var(--pb-vig)' }} />
                </radialGradient>
                <mask id="pb-shot" maskUnits="userSpaceOnUse" x="0" y="0" width={VB.w} height={VB.h}>
                    <path data-shot-mask d={SHOT.d} fill="none" stroke="white" strokeWidth="14" strokeLinecap="round" />
                </mask>
            </defs>

            {/* Apron band + hardwood */}
            <rect width={VB.w} height={VB.h} style={v('apron')} />
            <g className="font-mono" fontSize="14" letterSpacing="8" textAnchor="middle" style={{ fill: 'var(--pb-apron-text)' }}>
                <text x="600" y="23">{processIntro.eyebrow.toUpperCase()}</text>
                <text x="600" y="660">{processIntro.title.toUpperCase()}</text>
            </g>
            <rect x="36" y="36" width="1128" height="600" fill="url(#pb-wood)" />
            <rect x="36" y="36" width="1128" height="600" fill="url(#pb-tone)" />
            <rect x="36" y="36" width="1128" height="600" fill="url(#pb-grain)" />

            {/* Painted keys and centre ring, under the lines */}
            <g style={{ fill: 'var(--pb-paint)' }} opacity="0.92">
                {KEYS.map((d) => (
                    <path key={d} data-paint d={d} />
                ))}
            </g>
            <circle data-paint cx="600" cy="336" r="62" fill="none" strokeWidth="10" opacity="0.92" style={{ stroke: 'var(--pb-ring)' }} />
            <rect x="36" y="36" width="1128" height="600" fill="url(#pb-vig)" />

            {/* Lines */}
            <g fill="none" strokeWidth="3" style={{ stroke: 'var(--pb-line)' }}>
                {COURT.map((d) => (
                    <path key={d} data-court d={d} />
                ))}
                <circle data-court cx="600" cy="336" r="72" />
                {COURT_DASHED.map((d) => (
                    <path key={d} data-paint d={d} strokeDasharray="9 10" />
                ))}
                {BASKETS.map((b) => (
                    <g key={b.board}>
                        <path data-court d={b.board} strokeWidth="5" />
                        <path data-court d={b.neck} />
                        <circle data-court cx={b.rim.cx} cy={b.rim.cy} r={HOOP.r} />
                    </g>
                ))}
            </g>

            {/* Centre-court monogram: Lemuel's own LA mark (Logo.jsx) on a centre disc inside the purple ring */}
            <g data-mono>
                <circle cx="600" cy="336" r="58" style={{ fill: 'var(--bg)' }} opacity="0.94" />
                <Logo x="545" y="281" width="110" height="110" className="" />
            </g>

            <Route halo />
            <Route />
            {/* Basket lights up when the shot lands */}
            <circle data-hoop cx={HOOP.cx} cy={HOOP.cy} r={HOOP.r} strokeWidth="4" className="fill-gold" style={{ stroke: 'var(--pb-line)' }} />

            {/* Step spots: dashed ghost underneath, gold disc on top */}
            {NODES.map((n, i) => (
                <g key={i}>
                    <circle cx={n.x} cy={n.y} r="30" fill="none" strokeWidth="2" strokeDasharray="5 6" style={{ stroke: 'var(--pb-route)' }} opacity="0.5" />
                    <g data-node>
                        <circle cx={n.x} cy={n.y} r="30" strokeWidth="6" className="fill-gold stroke-bg" />
                        <text x={n.x} y={n.y} dy="0.36em" textAnchor="middle" fontSize="28" className="fill-on-gold font-display">
                            {process[i].step}
                        </text>
                    </g>
                </g>
            ))}
        </svg>
    );
}

function Playbook() {
    return (
        <div data-playbook className="mt-24 lg:mt-32">
            <div className="mb-10">
                <p className="font-mono text-xs uppercase tracking-[0.28em] text-gold-text">{processIntro.eyebrow}</p>
                <h3 className="mt-3 font-display text-4xl uppercase leading-none text-text md:text-5xl">{processIntro.title}</h3>
            </div>

            {/* Perspective stages: the court (md+) and the step list (mobile) rise from the floor as you scroll */}
            {showCourt && (
                <div data-court-stage className="hidden [perspective:1600px] md:block">
                    <Court />
                </div>
            )}

            <div data-steps-stage className="[perspective:1400px]">
                <ol data-steps className={`relative grid gap-10 ${showCourt ? 'md:mt-8 md:grid-cols-3 md:gap-8' : ''}`}>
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
        </div>
    );
}

/** Pitch, outcomes, stack, proof and CTA for one service (used in the lg panel and the mobile accordion). */
function ServiceDetail({ service }) {
    return (
        <div>
            <p className="text-xl leading-snug text-text md:text-2xl md:leading-snug">{service.pitch}</p>

            <ol className="mt-8 border-t border-line">
                {service.outcomes.map((item, i) => (
                    <li key={item} className="flex gap-5 border-b border-line py-3.5 text-muted">
                        <span aria-hidden="true" className="pt-0.5 font-mono text-xs tracking-[0.2em] text-gold-text">
                            {pad(i + 1)}
                        </span>
                        <span>{item}</span>
                    </li>
                ))}
            </ol>

            <dl className="mt-6 grid grid-cols-[7rem_1fr] gap-x-4 gap-y-3 text-sm">
                <dt className="pt-px font-mono text-[11px] uppercase tracking-[0.22em] text-muted">Stack</dt>
                <dd className="font-mono text-[13px] text-text">{service.stack.join(' · ')}</dd>
                {service.proof && (
                    <>
                        <dt className="pt-px whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.22em] text-muted">In practice</dt>
                        <dd className="leading-relaxed text-muted">{service.proof}</dd>
                    </>
                )}
            </dl>

            <button
                type="button"
                onClick={() => discuss(service.title)}
                className="group mt-8 inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-on-gold transition hover:brightness-110"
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

    // Scroll motion — "the court rises": service rows are set upright one after another like tiles, and the
    // court lifts from a floor seen at an angle to face the viewer when centred, then tips away on exit.
    // Triggers are always untransformed wrappers so ScrollTrigger measurements stay stable.
    useLayoutEffect(() => {
        if (prefersReducedMotion()) return;
        const mm = gsap.matchMedia(root);

        // Rows tilt up from leaning toward the viewer (scrubbed, staggered). The stagger is spread over a fixed
        // budget so any number of services settles within the same scroll distance; with `cols` > 1 (md grid)
        // each visual row of cards rises together.
        const rows = (angle, y, z, cols = 1) => {
            const lines = Math.ceil(services.length / cols);
            const each = lines > 1 ? Math.min(0.25, 1.4 / (lines - 1)) : 0;
            return gsap.fromTo(
                '[data-service-row]',
                { rotateX: angle, y, z, opacity: 0, transformOrigin: '50% 100%' },
                {
                    rotateX: 0,
                    y: 0,
                    z: 0,
                    opacity: 1,
                    duration: 1,
                    ease: 'sine.inOut',
                    stagger: (i) => Math.floor(i / cols) * each,
                    scrollTrigger: { trigger: '[data-service-list]', start: 'top 88%', end: 'top 30%', scrub: 0.9 },
                }
            );
        };
        // Lift a plane from lying back (hinged on its bottom edge) to flat; optionally tip it away on exit.
        const rise = (target, trigger, { angle, z = 0, end, exit }) => {
            const tl = gsap.timeline({ scrollTrigger: { trigger, start: 'top bottom', end: exit ? 'bottom top' : end, scrub: 1 } });
            tl.fromTo(
                target,
                { rotateX: angle, z, opacity: 0.35, transformOrigin: '50% 100%' },
                { rotateX: 0, z: 0, opacity: 1, duration: exit ? 0.44 : 1, ease: 'sine.inOut' }
            );
            if (exit) {
                // Flat (identity) here, so swapping the hinge to the top edge is invisible.
                tl.set(target, { transformOrigin: '50% 0%' }, 0.62).to(target, { rotateX: -12, opacity: 0.6, duration: 0.38, ease: 'sine.in' }, 0.62);
            }
        };

        mm.add('(min-width: 768px) and (max-width: 1023px)', () => rows(-25, 60, -120, 2));
        mm.add('(min-width: 1024px)', () => rows(-25, 60, -120));
        mm.add('(min-width: 768px)', () => {
            if (showCourt) rise('[data-court-svg]', '[data-court-stage]', { angle: 55, z: -200, exit: true });
            else rise('[data-steps]', '[data-steps-stage]', { angle: 20, end: 'top 40%' });
        });
        mm.add('(max-width: 767px)', () => {
            rows(-12, 30, 0);
            rise('[data-steps]', '[data-steps-stage]', { angle: 20, end: 'top 40%' });
        });

        // Mobile (or no court): the vertical route fills as you scroll.
        mm.add(showCourt ? '(max-width: 767px)' : 'all', () => {
            gsap.fromTo(
                '[data-process-rail]',
                { scaleY: 0 },
                { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '[data-steps-stage]', start: 'top 75%', end: 'bottom 60%', scrub: true } }
            );
        });
        if (showCourt) {
            // md+: court lines draw once, then the play is scrubbed step by step.
            mm.add('(min-width: 768px)', () => {
                const stage = '[data-court-stage]';
                gsap.fromTo(
                    '[data-court]',
                    { drawSVG: '0%' },
                    { drawSVG: '100%', duration: 1.4, ease: 'power2.inOut', stagger: 0.06, scrollTrigger: { trigger: stage, start: 'top 85%', once: true } }
                );
                gsap.from('[data-paint]', { autoAlpha: 0, duration: 1, delay: 0.6, ease: 'power1.out', scrollTrigger: { trigger: stage, start: 'top 85%', once: true } });
                gsap.from('[data-mono]', {
                    autoAlpha: 0,
                    scale: 0.8,
                    transformOrigin: '50% 50%',
                    duration: 0.9,
                    delay: 0.9,
                    ease: 'power3.out',
                    scrollTrigger: { trigger: stage, start: 'top 85%', once: true },
                });

                const draw = (target, duration = 1) => [target, { drawSVG: '0%' }, { drawSVG: '100%', duration, ease: 'none' }];
                const pop = { scale: 0, transformOrigin: '50% 50%' };
                const nodes = gsap.utils.toArray('[data-node]');
                const tl = gsap.timeline({ scrollTrigger: { trigger: stage, start: 'top 75%', end: 'bottom 45%', scrub: 0.6 } });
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
        return () => mm.revert();
    }, []);

    // Scene layer — "emerging from the dark". Lives on the section-level wrapper, the heading and a vignette,
    // never on the rows / court (those belong to "the court rises" above), so the transforms don't fight.
    // ENTER (section top 100% → 45%): eyebrow + number fade up, then the heading zooms out of a blur into place
    // while the whole content wrapper rises to full size. EXIT (section bottom 45% → 0): the wrapper recedes and
    // dims while a vignette closes in from the edges like a spotlight going down.
    useLayoutEffect(() => {
        if (prefersReducedMotion()) return;
        const mm = gsap.matchMedia(root);
        const scene = (desktop) => {
            const wrap = root.current.querySelector('[data-scene]');
            const title = root.current.querySelector('#services-title');
            const kicker = title?.previousElementSibling; // number + eyebrow row of SectionHeader
            const k = desktop ? 1 : 0.5; // mobile: half the scale range, no blur
            const vh = () => window.innerHeight;

            // Scale around the part of the wrapper that is actually on screen during each phase.
            const enter = gsap.timeline({
                defaults: { ease: 'sine.out' },
                scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'top 45%', scrub: 0.8, invalidateOnRefresh: true },
            });
            enter.fromTo(
                wrap,
                { scale: 1 - 0.08 * k, opacity: 0.35, transformOrigin: () => `50% ${vh() * 0.25}px` },
                { scale: 1, opacity: 1, transformOrigin: () => `50% ${vh() * 0.25}px`, duration: 1 },
                0
            );
            if (kicker) enter.fromTo(kicker, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55 }, 0.05);
            if (title) {
                const blur = (px) => (desktop ? { filter: `blur(${px}px)` } : {});
                enter.fromTo(
                    title,
                    { scale: 1 + 0.35 * k, opacity: 0, letterSpacing: '0.06em', transformOrigin: '0% 50%', ...blur(12) },
                    { scale: 1, opacity: 1, letterSpacing: '-0.025em', duration: 0.75, ease: 'power2.out', ...blur(0) },
                    0.25
                );
            }

            const exit = gsap.timeline({
                defaults: { ease: 'sine.in' },
                scrollTrigger: { trigger: root.current, start: 'bottom 45%', end: 'bottom top', scrub: 0.8, invalidateOnRefresh: true },
            });
            const exitOrigin = () => `50% ${wrap.offsetHeight - vh() * 0.25}px`;
            exit.fromTo(wrap, { scale: 1, opacity: 1, transformOrigin: exitOrigin }, { scale: 1 - 0.06 * k, opacity: 0.5, transformOrigin: exitOrigin, duration: 1, immediateRender: false }, 0).fromTo(
                '[data-scene-vignette]',
                { opacity: 0 },
                { opacity: 0.8, duration: 1, immediateRender: false },
                0
            );
        };
        mm.add('(min-width: 768px)', () => scene(true));
        mm.add('(max-width: 767px)', () => scene(false));
        return () => mm.revert();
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
            <div data-scene className="container-x">
                <SectionHeader id="services-title" number="02" eyebrow={servicesIntro.eyebrow} title={servicesIntro.title} subtitle={servicesIntro.subtitle} />

                <div className="grid gap-12 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
                    {/* Service index: list (phones), 2-col grid (md), list beside the sticky detail panel (lg) */}
                    <ul
                        data-service-list
                        className="grid items-start border-t border-line [perspective:1400px] md:grid-cols-2 md:gap-x-10 md:border-t-0 lg:grid-cols-1 lg:border-t"
                    >
                        {services.map((service, i) => {
                            const open = active === i;
                            return (
                                <li
                                    key={service.id}
                                    data-service-row
                                    className={`relative border-b border-line ${i < 2 ? 'md:border-t lg:border-t-0' : ''}`}
                                >
                                    <h3>
                                        <button
                                            type="button"
                                            id={`service-tab-${service.id}`}
                                            aria-expanded={open}
                                            aria-controls={isDesktop ? 'service-detail' : `service-${service.id}`}
                                            onMouseEnter={() => activate(i)}
                                            onFocus={() => activate(i)}
                                            onClick={() => toggle(i)}
                                            className="group flex w-full items-center gap-5 py-6 text-left lg:gap-8"
                                        >
                                            <span
                                                aria-hidden="true"
                                                className={`w-12 shrink-0 font-display text-3xl leading-none transition-colors lg:w-16 lg:text-4xl ${open ? 'text-purple-text' : 'text-outline'}`}
                                            >
                                                {pad(i + 1)}
                                            </span>
                                            <span
                                                className={`flex-1 font-display text-[clamp(1.75rem,6vw,2.5rem)] uppercase leading-[0.95] tracking-tight transition-[color,translate] duration-300 md:text-[clamp(1.6rem,3.4vw,2.1rem)] lg:text-[clamp(2rem,3.3vw,3rem)] ${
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
                                        className={`pointer-events-none absolute -bottom-px left-0 h-0.5 w-full origin-left bg-linear-to-r from-gold to-purple-bright transition-transform duration-500 ease-out ${open ? 'scale-x-100' : 'scale-x-0'}`}
                                    />

                                    {/* Accordion body below lg (single column on phones, 2-col grid on tablets) */}
                                    <div
                                        id={`service-${service.id}`}
                                        role="region"
                                        aria-labelledby={`service-tab-${service.id}`}
                                        inert={!open}
                                        className={`grid transition-[grid-template-rows] duration-300 lg:hidden ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                                    >
                                        <div className="overflow-hidden">
                                            <div className="pb-8">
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
                            <div ref={panel} className="p-8 xl:p-10">
                                <div className="mb-8 flex items-end justify-between gap-6 border-b border-line pb-6">
                                    <h3 className="font-display text-3xl uppercase leading-[0.95] tracking-tight text-text xl:text-4xl">{current.title}</h3>
                                    <p aria-hidden="true" className="shrink-0 font-mono text-xs tracking-[0.2em] text-muted">
                                        <span className="text-gold-text">{pad((active ?? 0) + 1)}</span> / {pad(services.length)}
                                    </p>
                                </div>
                                <ServiceDetail service={current} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* How we'll work */}
                <Playbook />

                {/* CTA band: purple → black panel (pale lavender → paper in light), gold eyebrow and button */}
                <div className="bg-lakers relative mt-20 overflow-hidden rounded-[1.25rem] border border-purple-bright/35 px-6 py-12 text-text md:px-12 md:py-16 lg:mt-28">
                    <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
                        <div>
                            <p className="font-mono text-xs uppercase tracking-[0.28em] text-gold-text">Let&apos;s talk</p>
                            <h3 className="mt-3 font-display text-[clamp(2.5rem,6vw,5rem)] uppercase leading-[0.9] tracking-tight">
                                Have a project <span className="text-gradient-lakers">in mind?</span>
                            </h3>
                            <p className="mt-4 max-w-lg font-medium text-muted">Tell me what you need. I&apos;ll reply with next steps, a rough timeline and an honest estimate.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => discuss('')}
                            className="group inline-flex min-h-13 shrink-0 items-center gap-2 rounded-full bg-gold px-7 text-base font-semibold text-on-gold transition hover:-translate-y-0.5 hover:brightness-110"
                        >
                            Start a project
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Exit vignette: viewport-sized (fixed) but clipped to this section by the clip-path parent */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 [clip-path:inset(0)]">
                <div
                    data-scene-vignette
                    className="fixed inset-0 opacity-0"
                    style={{ background: 'radial-gradient(ellipse at center, transparent 30%, var(--bg) 95%)' }}
                />
            </div>
        </section>
    );
}
