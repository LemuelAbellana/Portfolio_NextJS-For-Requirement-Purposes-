'use client';

import { useLayoutEffect, useRef } from 'react';
import { gsap, ScrollTrigger, SplitText, prefersReducedMotion } from '@/lib/gsap';
import Signature from '@/components/ui/Signature';
import HeroLogo from '@/components/ui/HeroLogo';
import Button from '@/components/ui/Button';
import { availability, valueProp, heroInfo, credentials } from '@/data/hero';

// Editorial-poster hero: eyebrow, giant two-line name, value proposition, then the facts row and
// the credentials line across the full width. lg+: the interactive LA monogram sits right of the
// name + summary and spans from the ink top of "Lemuel" down to the summary's last baseline
// ("…team's plate."). Below lg the name needs the full width, so the monogram is hidden (the
// header already shows the logo).
const LINE_MASK = 'block pb-[0.06em] [clip-path:inset(-0.3em_-0.15em_0_-0.15em)]';
// A slightly heavier, size-aware stroke so the hollow surname stays legible.
const OUTLINE_STROKE = { WebkitTextStrokeWidth: 'clamp(1.5px, 0.016em, 2.5px)' };
// lg+ name size is a touch smaller than before so name + summary + monogram fit side by side
// from 1024px to 1920px without the monogram hitting its width cap.
// Below lg "ABELLANA" (about 3.5em wide) fills the row; svh keeps it in check on landscape phones.
const NAME_SIZE = 'text-[clamp(4rem,min((100vw-2.5rem)/3.5,18svh),10rem)] lg:text-[clamp(5rem,8.5vw,9rem)]';
// Ink top of the "Lemuel" signature below the h1's top edge, in the name's em (tuned to the fonts).
const INK_TOP_EM = 0.12;
// Monogram viewBox ratio (HeroLogo crops the SVG tight to the glyphs: 60.4 × 39).
const LOGO_RATIO = 604 / 390;
// The text column never gets narrower than this share of the row (nor than "ABELLANA" itself).
const MIN_TEXT_SHARE = 0.4;

// Layout offset of el inside ancestor (sums offsetTop up the offsetParent chain; ignores transforms).
function offsetWithin(el, ancestor) {
    let y = 0;
    for (let n = el; n && n !== ancestor; n = n.offsetParent) y += n.offsetTop;
    return y;
}

// Width of the glyphs only. SplitText wraps letters in block-level wrappers, so a range over the
// whole element reports the full row width; union the text nodes' own rects instead.
function textWidth(el) {
    if (!el) return 0;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let left = Infinity;
    let right = -Infinity;
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent.trim()) continue;
        range.selectNodeContents(n);
        const r = range.getBoundingClientRect();
        if (!r.width) continue;
        left = Math.min(left, r.left);
        right = Math.max(right, r.right);
    }
    return right > left ? right - left : 0;
}

export default function HeroSection() {
    const rootRef = useRef(null);
    const rowRef = useRef(null);
    const nameRef = useRef(null);
    const surnameRef = useRef(null);
    const baselineRef = useRef(null);
    const slotRef = useRef(null);

    // Intro: surname chars rise once the loader has finished; the first name signs itself on a loop.
    useLayoutEffect(() => {
        if (prefersReducedMotion()) return;
        let split;
        let fallback;
        // The signature is revealed between two slanted edges that move left to right like a pen:
        // `write` uncovers the ink, then `erase` follows it off. The slant matches the italic script.
        const sigEl = rootRef.current?.querySelector('[data-sig]');
        const SLANT = 7; // % of width the edge leans
        const pen = { erase: -20, write: -20 };
        const renderPen = () => {
            if (!sigEl) return;
            const { erase: e, write: w } = pen;
            sigEl.style.clipPath = `polygon(${e + SLANT}% -30%, ${w + SLANT}% -30%, ${w - SLANT}% 130%, ${e - SLANT}% 130%)`;
        };
        const ctx = gsap.context(() => {
            split = SplitText.create('[data-hero-line]', { type: 'chars', aria: 'none' });
            gsap.set(split.chars, { yPercent: 125 });
            // Signature starts unwritten (see the pen loop below).
            renderPen();
            gsap.set('[data-sig-flourish]', { drawSVG: '0%' });
            gsap.set('[data-hero-fade]', { autoAlpha: 0, y: 24 });
        }, rootRef);

        let played = false;
        let alive = true;
        const start = () => {
            if (played || !alive) return;
            played = true;
            ctx.add(() => {
                gsap.timeline({ defaults: { ease: 'power4.out' } })
                    .to(split.chars, { yPercent: 0, duration: 1.1, stagger: 0.035 }, 0.5)
                    .to('[data-hero-fade]', { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08 }, 1.2);

                // Signature loop: written left to right like a pen, flourish underneath, held for 3s,
                // then wiped away left to right the same way, and signed again. Below lg it is signed once and
                // stays: redrawing it forever costs battery and competes with scrolling.
                const loop = window.matchMedia('(min-width: 1024px)').matches;
                const sig = gsap
                    .timeline(loop ? { repeat: -1, repeatDelay: 0.4 } : {})
                    .set(pen, { write: -20, erase: -20, onComplete: renderPen }, 0)
                    .to(pen, { write: 120, duration: 1.9, ease: 'power1.inOut', onUpdate: renderPen }, 0)
                    .fromTo('[data-sig-flourish]', { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: 0.6, ease: 'power2.inOut' }, 1.6);
                if (!loop) return;
                sig.to(pen, { erase: 120, duration: 1.2, ease: 'power1.in', onUpdate: renderPen }, '+=3').to('[data-sig-flourish]', { drawSVG: '100% 100%', duration: 0.5, ease: 'power1.in' }, '<0.5');

                // Don't keep signing while the signature is off screen.
                ScrollTrigger.create({
                    trigger: sigEl,
                    start: 'top bottom',
                    end: 'bottom top',
                    onToggle: (self) => (self.isActive ? sig.resume() : sig.pause()),
                });
            });
        };
        // Wait for webfonts so the signature is measured at its real size before it is drawn.
        const play = () => (document.fonts ? document.fonts.ready.then(start) : start());

        const introSeen = window.__introDone || document.documentElement.hasAttribute('data-intro-seen');
        if (introSeen) play();
        else {
            window.addEventListener('intro-done', play, { once: true });
            fallback = setTimeout(play, 4000); // never leave the hero hidden
        }

        return () => {
            alive = false;
            window.removeEventListener('intro-done', play);
            clearTimeout(fallback);
            ctx.revert();
            split?.revert();
            if (sigEl) sigEl.style.clipPath = '';
        };
    }, []);

    // lg+: size the monogram slot from the measured text column (signature ink top → last baseline
    // of the summary). Layout offsets (offsetTop) ignore the intro transforms, so this is stable
    // while things animate. Width follows the ratio, capped so the text column stays readable.
    useLayoutEffect(() => {
        const row = rowRef.current;
        const slot = slotRef.current;
        if (!row || !slot) return;
        let frame = 0;
        const fit = () => {
            frame = 0;
            const name = nameRef.current;
            const baseline = baselineRef.current;
            if (!name || !baseline || slot.offsetParent === null) return; // hidden below lg
            const top = offsetWithin(name, row) + INK_TOP_EM * parseFloat(getComputedStyle(name).fontSize);
            const height = offsetWithin(baseline, row) - top;
            const minText = Math.max(textWidth(surnameRef.current), row.clientWidth * MIN_TEXT_SHARE);
            const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
            const width = Math.max(0, Math.min(height * LOGO_RATIO, row.clientWidth - gap - minText));
            slot.style.marginTop = `${top}px`;
            slot.style.width = `${width}px`;
            slot.style.height = `${width / LOGO_RATIO}px`;
        };
        fit();
        // Coalesce to one update per frame (the slot's width reflows the text column it observes).
        const ro = new ResizeObserver(() => {
            if (!frame) frame = requestAnimationFrame(fit);
        });
        ro.observe(row);
        ro.observe(nameRef.current);
        ro.observe(baselineRef.current.parentElement);
        document.fonts?.ready.then(() => slotRef.current && fit());
        return () => {
            ro.disconnect();
            cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <section id="home" ref={rootRef} aria-label="Introduction" className="relative flex min-h-[100svh] flex-col pt-24 pb-8 md:pt-32 lg:pb-10">
            <div className="container-x flex flex-1 flex-col justify-end">
                <div className="min-w-0">
                    <p
                        data-hero-fade
                        className="inline-flex items-center gap-3 font-mono text-xs uppercase tracking-[0.02em] text-muted max-lg:pl-1 min-[380px]:tracking-[0.07em] sm:tracking-[0.22em]"
                    >
                        <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                            <span className="absolute -inset-1 rounded-full bg-emerald-500/25" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                        </span>
                        {availability}
                    </p>

                    {/* lg+: text column (name + summary) beside the monogram slot, which the effect
                        above sizes to span signature ink top → summary's last baseline. */}
                    <div ref={rowRef} className="relative mt-4 md:mt-6 lg:flex lg:items-start lg:gap-x-[clamp(2rem,3.5vw,4rem)]">
                        <div className="min-w-0 lg:flex-1">
                            <h1
                                ref={nameRef}
                                aria-label="Lemuel Abellana"
                                className={`min-w-0 font-display uppercase leading-[0.9] tracking-tight text-text ${NAME_SIZE}`}
                            >
                                {/* Masks for the char rise: clip only the bottom edge (negative top/sides)
                                    so tall glyphs and the outline stroke are never cut off. */}
                                <span className="block normal-case" aria-hidden="true">
                                    <Signature text="Lemuel" className="-mb-[0.12em] -ml-[0.05em] block h-[1.6em] w-auto max-w-full text-text" />
                                </span>
                                <span className={`${LINE_MASK} -mt-[0.08em]`} aria-hidden="true">
                                    <span ref={surnameRef} data-hero-line className="text-outline block" style={OUTLINE_STROKE}>
                                        Abellana
                                    </span>
                                </span>
                            </h1>

                            <p data-hero-fade className="mt-5 max-w-xl text-lg md:mt-7 leading-relaxed text-text md:text-xl">
                                {valueProp}
                                {/* Zero-size marker: its offsetTop is the last line's baseline. */}
                                <span ref={baselineRef} className="inline-block" aria-hidden="true" />
                            </p>
                        </div>

                        {/* 3D hand-off target: nothing animates this wrapper (HeroLogo animates inner
                            elements only), and its box is exactly the visible monogram. */}
                        <div ref={slotRef} data-model-slot="hero" aria-hidden="true" className="hidden shrink-0 lg:block">
                            <HeroLogo className="h-full w-full" />
                        </div>
                    </div>
                </div>

                <div data-hero-fade className="mt-6 flex gap-3 md:mt-8 lg:hidden">
                    <Button
                        href="#contact"
                        onClick={(e) => {
                            e.preventDefault();
                            document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="min-h-13 flex-1 whitespace-nowrap sm:flex-none"
                    >
                        Start a project
                    </Button>
                    <Button href="/projects" variant="outline" className="min-h-13 flex-1 whitespace-nowrap sm:flex-none">
                        See all projects
                    </Button>
                </div>

                {/* Facts: one editorial row, hairline rules, numbered mono labels. 2×2 on tablets, one line each on phones. */}
                <dl data-hero-fade className="mt-8 grid border-t border-line sm:mt-10 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
                    {heroInfo.map((item, i) => (
                        <div
                            key={item.label}
                            className={`min-w-0 border-line py-2.5 max-sm:flex max-sm:items-baseline max-sm:gap-4 sm:py-5 sm:pr-4 ${i > 0 ? 'max-sm:border-t' : ''} ${i % 2 ? 'sm:border-l sm:pl-5' : ''} ${i >= 2 ? 'sm:border-t lg:border-t-0' : ''} ${i > 0 ? 'lg:border-l lg:pl-6' : ''}`}
                        >
                            <dt className="flex items-baseline gap-2.5 font-mono text-[0.75rem] uppercase tracking-[0.1em] text-muted max-sm:w-26 max-sm:shrink-0 sm:tracking-[0.22em] lg:text-[0.66rem]">
                                <span className="text-gold-text" aria-hidden="true">
                                    {String(i + 1).padStart(2, '0')}
                                </span>
                                {item.label}
                            </dt>
                            <dd className="text-[0.95rem] font-medium leading-snug text-text max-sm:text-balance sm:mt-2" title={item.title}>
                                {item.value}
                            </dd>
                        </div>
                    ))}
                </dl>

                <ul
                    data-hero-fade
                    aria-label="Credentials"
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 font-mono text-[0.75rem] uppercase tracking-[0.1em] text-muted lg:pt-5 lg:text-[0.68rem] lg:tracking-[0.18em]"
                >
                    {credentials.map((item, i) => (
                        // Below lg: skip what the facts right above already say.
                        <li key={item} className={`flex items-center gap-4 ${heroInfo.some((f) => f.value === item) ? 'max-lg:hidden' : ''}`}>
                            {i > 0 && (
                                <span className="text-gold-text" aria-hidden="true">
                                    ✦
                                </span>
                            )}
                            {item}
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
