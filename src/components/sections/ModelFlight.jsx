'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '@/lib/gsap';
import { sound } from '@/lib/sound';
import { schedule } from '@/components/three/gl';
import { createLogoScene } from '@/components/three/LogoModel';
import { profile } from '@/data/profile';

/**
 * The LA monogram as a real 3D model: it lives in the hero, flies into the About section, and the
 * About stage then turns over like a card to show the portrait on its back.
 *
 * - One transparent canvas (pointer-events-none) and two DOM anchors: [data-model-slot="hero"] (hero
 *   monogram box, lg+) and [data-model-slot="about"] (the About card). World units are CSS px, so the
 *   model lines up exactly. lg+: the canvas is fixed over the viewport and the model is placed from
 *   both anchors every frame. Otherwise the canvas sits inside the About card and scrolls with it.
 * - lg+ with a hero slot: the model replaces the flat hero SVG from its first rendered frame (the
 *   SVG stays as layout box + fallback, at opacity 0, data-live="on"). In the hero it has an
 *   entrance after the intro, pointer tilt, hover lift and a click hop; these blend out over
 *   p 0 → 0.1. Scroll progress (scrubbed) drives a curved flight into the About card and back.
 * - Otherwise: it lives on the About card and spins in when the card enters view (and out again
 *   when you scroll back above it).
 * - Card flip (scrubbed, reversible): once docked, the About card turns 0 → 180° (CSS 3D) to show
 *   the portrait. The model turns with the front face (same pivot, same perspective as the camera)
 *   and is hidden past 90°. Docked extras (drag to spin, tilt, idle float) are off while flipped.
 * - The render loop runs only while the hero slot, the bridge or the About card is on screen and
 *   the tab is visible. Reduced motion / no WebGL: three is never loaded (or gives up), the hero
 *   keeps its SVG and the About card shows the portrait as its front (data-live="off").
 *
 * Also renders the "bridge" between Hero and About that gives the flight room.
 */

const BRIDGE_LINES = [
    { text: 'Web', align: 'text-left', tone: 'text-muted/25', dir: -1 },
    { text: 'Mobile', align: 'text-center', tone: 'text-outline', dir: 1 },
    { text: 'AI', align: 'text-right', tone: 'text-muted/25', dir: -1 },
];

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const DOCK_FILL = 0.78; // share of the About card the model's front face fills
const DOCK_PERSPECTIVE = 1400; // px, camera distance when the canvas sits in the card
const CANVAS_FLIGHT = 'pointer-events-none invisible fixed inset-x-0 top-0 z-30 block h-lvh w-full opacity-0';
const CANVAS_DOCK = 'pointer-events-none invisible absolute -inset-[5%] block h-[110%] w-[110%] opacity-0';
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const clamp1 = (v) => Math.min(1, Math.max(-1, v));
const smooth = (a, b, v) => {
    const t = clamp01((v - a) / (b - a));
    return t * t * (3 - 2 * t);
};
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const introSeen = () => window.__introDone || document.documentElement.hasAttribute('data-intro-seen');

// Wires the live scene to the page. Returns a cleanup function.
function start(api, canvas, slot, bridge, host) {
    const { model, size, camera } = api;
    const card = slot.querySelector('[data-about-card]');
    // Separate tween targets so one tween's overwrite never kills another (e.g. the scrubbed flight).
    const flight = { p: 0 };
    const intro = { t: 1 }; // About spin-in (dock mode)
    const heroIn = { t: 0 }; // hero entrance
    const jump = { y: 0, r: 0 }; // hero click hop
    const flip = { angle: 0 }; // About card flip, degrees (scrubbed)
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 }; // About pointer tilt
    const htilt = { x: 0, y: 0, tx: 0, ty: 0 }; // hero pointer tilt
    const hover = { v: 0, to: 0 }; // hero hover lift
    const spin = { v: 0, a: 0, dragging: false, lastX: 0 };
    let mode = 'dock';
    let heroSlot = null;
    let heroClaimed = false;
    let flipped = false;
    let flipTween = null;
    let persp = '';
    let shown = false;
    let vw = 0;
    let vh = 0;
    let raf = 0;
    let dead = false;
    let last = 0;
    const visible = new Set();

    let dockRect = null; // the card inside its own canvas (dock mode)
    const resize = () => {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w === vw && h === vh) return; // e.g. a phone's address bar sliding away
        vw = w;
        vh = h;
        const sw = slot.clientWidth;
        const sh = slot.clientHeight;
        dockRect = { left: (w - sw) / 2, top: (h - sh) / 2, width: sw, height: sh };
        api.setSize(w, h, mode === 'dock' ? DOCK_PERSPECTIVE : undefined);
    };
    // Moves the canvas over the viewport (flight) or into the card (dock).
    const place = (m) => {
        mode = m;
        shown = false;
        vw = 0;
        canvas.className = m === 'flight' ? CANVAS_FLIGHT : CANVAS_DOCK;
        canvas.style.visibility = '';
        (m === 'flight' ? host : slot).append(canvas);
        resize();
    };

    // Rect → model placement (centre in world px, uniform scale so the front face fits the rect).
    const fit = (r, fill) => ({
        x: r.left + r.width / 2 - vw / 2,
        y: vh / 2 - (r.top + r.height / 2),
        s: Math.max(0.001, Math.min(r.width / size.w, r.height / size.h) * fill),
        h: r.height,
    });

    // The hero SVG hides only in a frame where the model is drawn, and comes back if 3D goes away.
    const claimHero = () => {
        if (heroClaimed || !heroSlot) return;
        heroClaimed = true;
        heroSlot.style.opacity = '0';
        heroSlot.dataset.live = 'on';
    };
    const releaseHero = () => {
        if (!heroSlot) return;
        heroClaimed = false;
        heroSlot.style.opacity = '';
        delete heroSlot.dataset.live;
    };

    const applyFlip = () => {
        if (card) card.style.transform = `rotateY(${flip.angle.toFixed(2)}deg)`;
        const f = flip.angle > 5;
        if (f === flipped) return;
        flipped = f;
        slot.style.cursor = f ? 'auto' : '';
        if (f) {
            spin.dragging = false;
            spin.v = 0;
            tilt.tx = 0;
            tilt.ty = 0;
        }
    };
    const resetCard = () => {
        flip.angle = 0;
        flipped = false;
        persp = '';
        if (card) card.style.transform = '';
        slot.style.perspective = '';
        slot.style.perspectiveOrigin = '';
        slot.style.cursor = '';
    };

    const update = (now, k) => {
        const R = mode === 'dock' ? dockRect : slot.getBoundingClientRect();
        const B = fit(R, DOCK_FILL);
        const tSec = now / 1000;
        let x = B.x;
        let y = B.y;
        let z = 0;
        let s = B.s;
        let rx = 0;
        let ry = 0;
        let rz = 0;
        let dockW = 1;
        let alpha;

        tilt.x += (tilt.tx - tilt.x) * 0.1 * k;
        tilt.y += (tilt.ty - tilt.y) * 0.1 * k;
        htilt.x += (htilt.tx - htilt.x) * 0.1 * k;
        htilt.y += (htilt.ty - htilt.y) * 0.1 * k;
        hover.v += (hover.to - hover.v) * 0.12 * k;

        if (mode === 'flight' && heroSlot) {
            claimHero();
            const p = flight.p;
            const A = fit(heroSlot.getBoundingClientRect(), 1);
            const e = easeInOut(p);
            const arc = Math.sin(Math.PI * e);
            // Quadratic curve whose control point is pulled toward the viewport centre.
            const cx = (A.x + B.x) * 0.15;
            const cy = (A.y + B.y) * 0.15;
            const u = 1 - e;
            x = u * u * A.x + 2 * u * e * cx + e * e * B.x;
            y = u * u * A.y + 2 * u * e * cy + e * e * B.y;
            z = arc * vh * 0.12;
            s = (A.s + (B.s - A.s) * e) * (1 + 0.22 * arc);
            ry = TAU * e;
            rx = 0.42 * arc;
            rz = -0.14 * Math.sin(TAU * e);
            // Hero-only charm (entrance, tilt, hover lift, click hop, idle float), gone by p = 0.1.
            const hw = 1 - smooth(0, 0.1, p);
            if (hw > 0) {
                const rest = 1 - heroIn.t;
                y += (-rest * A.h * 0.35 + jump.y * A.h * 0.16 + hover.v * A.h * 0.03 + Math.sin(tSec * 1.2) * A.h * 0.012) * hw;
                z += hover.v * A.h * 0.1 * hw;
                s *= 1 + (-0.15 * rest + 0.03 * hover.v) * hw;
                ry += (-35 * DEG * rest + jump.r + htilt.y + Math.sin(tSec * 0.7) * 0.05) * hw;
                rx += htilt.x * hw;
            }
            alpha = Math.max(clamp01(heroIn.t * 2.5), 1 - hw);
            dockW = smooth(0.88, 1, p);
        } else {
            const t = intro.t;
            s = B.s * (0.6 + 0.4 * t);
            ry = -TAU * (1 - t);
            alpha = clamp01(t * 4);
            dockW = t;
        }

        // Docked extras: drag spin with inertia (settles back front-on), pointer tilt, idle float.
        // `free` fades them out over the first 5° of the card flip.
        const fDeg = flip.angle;
        const free = 1 - smooth(0, 5, fDeg);
        if (!spin.dragging) {
            spin.a += spin.v * k;
            spin.v *= Math.pow(0.94, k);
            if (Math.abs(spin.v) < 0.002) spin.a += (Math.round(spin.a / TAU) * TAU - spin.a) * 0.05 * k;
        }
        const idle = spin.dragging ? 0 : free;
        y += Math.sin(tSec * 1.1) * B.h * 0.015 * dockW * idle;
        ry += (spin.a + tilt.y * free + Math.sin(tSec * 0.6) * 0.14 * idle) * dockW;
        rx += (tilt.x * free + Math.sin(tSec * 0.8) * 0.04 * idle) * dockW;

        // Card flip: the model turns with the front face, around the card's vertical centre line
        // (z = 0). CSS rotateY(+) and three's rotation.y(+) both turn the right edge away.
        const fr = fDeg * DEG * dockW;
        ry += fr;
        if (fDeg > 0.01) {
            // Match the card's CSS perspective to the camera (eye at the viewport centre).
            const pv = `${camera.position.z.toFixed(1)}px`;
            const po = `${(vw / 2 - R.left).toFixed(1)}px ${(vh / 2 - R.top).toFixed(1)}px`; // constant in dock mode
            if (pv + po !== persp) {
                persp = pv + po;
                slot.style.perspective = pv;
                slot.style.perspectiveOrigin = po;
            }
        }
        if (fDeg > 90) alpha = 0; // the back (portrait) faces the viewer

        canvas.style.opacity = String(alpha);
        if (alpha <= 0.001) return;
        model.scale.setScalar(s);
        // Shift back so the front face (not the centre) sits on z = 0, where 1 unit = 1 px.
        const d = size.front * s;
        model.position.set(x - d * Math.sin(fr), y, z - d * Math.cos(fr));
        model.rotation.set(rx, ry, rz);
        api.render();
    };

    const frame = (now) => {
        raf = requestAnimationFrame(frame);
        const k = last ? Math.min(3, (now - last) / 16.667) : 1;
        last = now;
        update(now, k);
        // Shown only after a fresh frame is drawn, so a stale image never flashes on restart.
        if (!shown) {
            shown = true;
            canvas.style.visibility = 'visible';
        }
    };

    const sync = () => {
        const run = !dead && !document.hidden && (mode === 'flight' ? visible.size > 0 : visible.has(slot));
        if (run && !raf) {
            last = 0;
            raf = requestAnimationFrame(frame);
        } else if (!run && raf) {
            cancelAnimationFrame(raf);
            raf = 0;
            // Never leave a stale frame on screen while the loop is stopped.
            shown = false;
            canvas.style.visibility = 'hidden';
        }
    };

    const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => (en.isIntersecting ? visible.add(en.target) : visible.delete(en.target)));
        sync();
    });
    const heroEl = document.querySelector('[data-model-slot="hero"]');
    [heroEl, bridge, slot].forEach((el) => el && io.observe(el));

    // Mode per breakpoint (rebuilt when crossing lg).
    const stage = slot.closest('[data-about-stage]') || slot;
    const col = stage.parentElement || stage;
    // Scroll at which the About card's centre (un-stuck position) reaches mid-viewport = docked.
    const dockAt = () => {
        const colTop = col.getBoundingClientRect().top + window.scrollY;
        const sr = slot.getBoundingClientRect();
        const inStage = sr.top - stage.getBoundingClientRect().top;
        return Math.max(1, colTop + inStage + sr.height / 2 - window.innerHeight / 2);
    };
    const mm = gsap.matchMedia();
    mm.add({ lg: '(min-width: 1024px)', small: '(max-width: 1023.98px)' }, (ctx) => {
        const offs = [];
        heroSlot = document.querySelector('[data-model-slot="hero"]');
        const canFly = ctx.conditions.lg && heroSlot && heroSlot.getBoundingClientRect().width > 0;
        place(canFly ? 'flight' : 'dock');
        sync();
        if (canFly) {
            intro.t = 1;
            // p: 0 at the very top → 1 when docked. Scrubbed both ways.
            gsap.fromTo(flight, { p: 0 }, { p: 1, ease: 'none', scrollTrigger: { start: 0, end: dockAt, scrub: 0.8, invalidateOnRefresh: true } });

            // Hero entrance, timed like the hero SVG's (after the loader, once the name has risen).
            // If the SVG is already showing (3D arrived late), take over in place instead.
            const enter = (delay) => gsap.fromTo(heroIn, { t: 0 }, { t: 1, duration: 1.2, delay, ease: 'power3.out', overwrite: true });
            const letters = heroSlot.querySelector('[data-l-in]');
            const svgShown = !letters || parseFloat(getComputedStyle(letters).opacity) > 0.5;
            if (introSeen() && svgShown) heroIn.t = 1;
            else if (introSeen()) enter(0.3);
            else {
                heroIn.t = 0;
                let started = false;
                const onIntro = () => {
                    if (started) return;
                    started = true;
                    enter(1.3);
                };
                const timer = setTimeout(onIntro, 4000); // never leave the hero empty
                window.addEventListener('intro-done', onIntro, { once: true });
                offs.push(() => {
                    clearTimeout(timer);
                    window.removeEventListener('intro-done', onIntro);
                });
            }

            // Hero interactions (the canvas never takes pointer events: listen on the section / slot).
            const hs = heroSlot;
            const area = hs.closest('section') || hs;
            let hop = null;
            const onHeroMove = (e) => {
                if (e.pointerType !== 'mouse') return;
                const r = hs.getBoundingClientRect();
                const span = Math.max(r.width, 360);
                htilt.ty = clamp1((e.clientX - (r.left + r.width / 2)) / span) * 11 * DEG;
                htilt.tx = clamp1((e.clientY - (r.top + r.height / 2)) / span) * 11 * DEG;
            };
            const onHeroOut = () => {
                htilt.tx = 0;
                htilt.ty = 0;
            };
            const onHeroEnter = (e) => {
                if (e.pointerType !== 'mouse' || flight.p > 0.1) return;
                hover.to = 1;
                sound.hover();
            };
            const onHeroLeave = () => {
                hover.to = 0;
            };
            const onHeroClick = () => {
                if (flight.p > 0.1 || hop?.isActive()) return;
                sound.click();
                // Quick hop with a full turn that lands front-on again.
                hop = gsap
                    .timeline()
                    .to(jump, { y: 1, duration: 0.22, ease: 'power2.out' })
                    .to(jump, { y: 0, duration: 0.55, ease: 'bounce.out' })
                    .fromTo(jump, { r: 0 }, { r: TAU, duration: 0.8, ease: 'power3.out', onComplete: () => (jump.r = 0) }, 0);
            };
            area.addEventListener('pointermove', onHeroMove);
            area.addEventListener('pointerleave', onHeroOut);
            hs.addEventListener('pointerenter', onHeroEnter);
            hs.addEventListener('pointerleave', onHeroLeave);
            hs.addEventListener('click', onHeroClick);
            offs.push(() => {
                hop?.kill();
                area.removeEventListener('pointermove', onHeroMove);
                area.removeEventListener('pointerleave', onHeroOut);
                hs.removeEventListener('pointerenter', onHeroEnter);
                hs.removeEventListener('pointerleave', onHeroLeave);
                hs.removeEventListener('click', onHeroClick);
            });
        } else {
            heroSlot = null;
            intro.t = 0;
            // Spins in when the card enters view, spins back out when you scroll back above it.
            const play = () => gsap.to(intro, { t: 1, duration: 1.5, ease: 'power3.out', overwrite: true });
            const back = () => gsap.to(intro, { t: 0, duration: 0.5, ease: 'power2.in', overwrite: true });
            const st = ScrollTrigger.create({ trigger: slot, start: 'top 85%', onEnter: play, onLeaveBack: back });
            if (st.progress > 0) play(); // already scrolled past (e.g. reload mid-page)
        }

        // Card flip. lg+ (sticky stage): from just after docking, done after ~40% of the remaining
        // sticky range, then it holds on the portrait until the stage un-sticks. Below lg: while the
        // card's centre moves from 60% to 25% of the viewport.
        if (card && !dead) {
            let range;
            if (ctx.conditions.lg) {
                const flipStart = () => dockAt() + window.innerHeight * 0.08;
                const flipEnd = () => {
                    const s0 = flipStart();
                    const top = parseFloat(getComputedStyle(stage).top) || 0;
                    const unstick = col.getBoundingClientRect().bottom + window.scrollY - stage.offsetHeight - top;
                    return s0 + Math.max(160, (unstick - s0) * 0.4);
                };
                range = { start: flipStart, end: flipEnd };
            } else {
                range = { trigger: slot, start: 'center 60%', end: 'center 25%' };
            }
            flipTween = gsap.fromTo(
                flip,
                { angle: 0 },
                { angle: 180, ease: 'none', onUpdate: applyFlip, scrollTrigger: { ...range, scrub: 0.6, invalidateOnRefresh: true } }
            );
            applyFlip();
        }

        return () => {
            offs.forEach((fn) => fn());
            gsap.killTweensOf([flight, intro, heroIn, jump, flip]);
            flipTween = null;
            releaseHero();
            resetCard();
            heroSlot = null;
            mode = 'dock';
            flight.p = 0;
            intro.t = 1;
            heroIn.t = 0;
            jump.y = 0;
            jump.r = 0;
            hover.to = 0;
        };
    });

    // Docked interaction, on the About card (the canvas never takes pointer events). Front only.
    const onEnter = (e) => {
        if (e.pointerType === 'mouse' && !flipped) sound.hover();
    };
    const onMove = (e) => {
        if (flipped) return;
        const r = slot.getBoundingClientRect();
        const nx = clamp1(((e.clientX - r.left) / r.width) * 2 - 1);
        const ny = clamp1(((e.clientY - r.top) / r.height) * 2 - 1);
        const max = 15 * DEG;
        tilt.ty = nx * max;
        tilt.tx = ny * max;
        if (spin.dragging) {
            const dx = e.clientX - spin.lastX;
            spin.lastX = e.clientX;
            spin.v = dx * 0.012;
            spin.a += spin.v;
        }
    };
    const onLeave = () => {
        tilt.tx = 0;
        tilt.ty = 0;
    };
    const onDown = (e) => {
        if (flipped || (e.pointerType === 'mouse' && e.button !== 0)) return;
        spin.dragging = true;
        spin.lastX = e.clientX;
        spin.v = 0;
        slot.setPointerCapture?.(e.pointerId);
        sound.click();
    };
    const onUp = (e) => {
        spin.dragging = false;
        if (slot.hasPointerCapture?.(e.pointerId)) slot.releasePointerCapture(e.pointerId);
        if (e.pointerType !== 'mouse') onLeave();
    };
    const onVis = () => sync();
    const onLost = () => {
        dead = true;
        sync();
        // Back to the static fallbacks: hero SVG visible, portrait as the About card's front.
        flipTween?.scrollTrigger?.kill();
        flipTween?.kill();
        flipTween = null;
        releaseHero();
        resetCard();
        slot.dataset.live = 'off';
    };

    slot.addEventListener('pointerenter', onEnter);
    slot.addEventListener('pointermove', onMove);
    slot.addEventListener('pointerleave', onLeave);
    slot.addEventListener('pointerdown', onDown);
    slot.addEventListener('pointerup', onUp);
    slot.addEventListener('pointercancel', onUp);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVis);
    canvas.addEventListener('webglcontextlost', onLost);

    slot.dataset.live = 'on';

    return () => {
        cancelAnimationFrame(raf);
        raf = 0;
        io.disconnect();
        mm.revert();
        slot.removeEventListener('pointerenter', onEnter);
        slot.removeEventListener('pointermove', onMove);
        slot.removeEventListener('pointerleave', onLeave);
        slot.removeEventListener('pointerdown', onDown);
        slot.removeEventListener('pointerup', onUp);
        slot.removeEventListener('pointercancel', onUp);
        window.removeEventListener('resize', resize);
        document.removeEventListener('visibilitychange', onVis);
        canvas.removeEventListener('webglcontextlost', onLost);
        delete slot.dataset.live;
        resetCard();
        canvas.remove();
        api.dispose();
    };
}

export default function ModelFlight() {
    const hostRef = useRef(null);
    const bridgeRef = useRef(null);

    // The 3D model.
    useEffect(() => {
        const slot = document.querySelector('[data-model-slot="about"]');
        if (!slot) return;
        if (prefersReducedMotion()) {
            // Static: the About card shows the portrait as its front; the hero keeps its SVG.
            slot.dataset.live = 'off';
            return () => delete slot.dataset.live;
        }
        let disposed = false;
        let teardown = () => {};
        const canvas = document.createElement('canvas');
        canvas.setAttribute('aria-hidden', 'true');
        // lg+ shows it in the hero, so right away; phones only on the About card, so in a quiet moment.
        const job = schedule(async (step) => {
            try {
                const api = await createLogoScene(canvas, step);
                if (disposed) return api.dispose();
                teardown = start(api, canvas, slot, bridgeRef.current, hostRef.current);
            } catch {
                // No WebGL / failed import: the About card shows the portrait; the hero keeps its SVG.
                if (!disposed) slot.dataset.live = 'off';
            }
        }, window.matchMedia('(min-width: 1024px)').matches);
        const near = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && job.hurry(), { rootMargin: '50% 0px' }); // not near while the hero (or the loader) plays
        near.observe(slot);
        return () => {
            disposed = true;
            near.disconnect();
            job.cancel();
            teardown();
        };
    }, []);

    // Bridge words drift apart a little as you scroll past (scroll-linked, no loop).
    useLayoutEffect(() => {
        if (prefersReducedMotion()) return;
        const ctx = gsap.context(() => {
            gsap.utils.toArray('[data-bridge-line]').forEach((el) => {
                const dir = Number(el.dataset.dir) || 1;
                gsap.fromTo(
                    el,
                    { xPercent: -6 * dir },
                    { xPercent: 6 * dir, ease: 'none', scrollTrigger: { trigger: bridgeRef.current, start: 'top bottom', end: 'bottom top', scrub: true } }
                );
            });
        }, bridgeRef);
        return () => ctx.revert();
    }, []);

    return (
        <>
            <div
                ref={bridgeRef}
                aria-hidden="true"
                className="relative flex select-none flex-col justify-center overflow-hidden py-8 sm:min-h-[45vh] sm:py-16 lg:min-h-[80vh]"
            >
                <div className="container-x">
                    <p className="mb-6 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] text-gold-text">
                        <span className="h-3.5 w-[3px] rounded-full bg-purple-bright" />
                        {profile.title}
                    </p>
                    {BRIDGE_LINES.map((l) => (
                        <span
                            key={l.text}
                            data-bridge-line
                            data-dir={l.dir}
                            className={`block max-lg:will-change-transform font-display text-[29vw] uppercase leading-[0.86] tracking-tight sm:text-[clamp(4.5rem,17vw,15rem)] ${l.align} ${l.tone}`}
                        >
                            {l.text}
                        </span>
                    ))}
                </div>
            </div>
            <div ref={hostRef} />
        </>
    );
}
