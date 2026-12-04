import Logo from '@/components/ui/Logo';
import { gsap } from '@/lib/gsap';

// "Flip" (/card): a giant business card is dealt onto the screen — it swings in on the Y axis
// from edge-on (90°), coming forward out of depth, and lands flat. A solid backplate fades in
// underneath so the cover is fully opaque around the card's rounded corners.
// Reveal flips the card onward to -90° (edge-on, receding) while the backplate fades away.

const DURATION = 0.85;

function Layer() {
    return (
        <div data-flip-stage className="absolute inset-0" style={{ perspective: '1600px' }}>
            {/* Solid backplate: guarantees full coverage at the end of cover. */}
            <div data-flip-back className="absolute inset-0 bg-bg" style={{ opacity: 0 }} />

            <div
                data-flip-card
                className="absolute inset-3 overflow-hidden rounded-[2rem] border border-line bg-elev shadow-card will-change-transform [backface-visibility:hidden] [-webkit-backface-visibility:hidden] sm:inset-6 md:inset-10"
            >
                {/* Purple wash from the top-left + a court circle cropped by the right edge. */}
                <div
                    className="absolute inset-0"
                    style={{ background: 'radial-gradient(70% 60% at 0% 0%, color-mix(in srgb, var(--purple) 26%, transparent), transparent 70%)' }}
                />
                <svg viewBox="0 0 200 200" className="absolute -right-1/4 top-1/2 aspect-square h-[120%] -translate-y-1/2 text-line" fill="none" stroke="currentColor" strokeWidth="0.8">
                    <circle cx="100" cy="100" r="60" />
                    <circle cx="100" cy="100" r="96" strokeDasharray="3 5" />
                </svg>

                <div className="absolute left-6 top-6 sm:left-8 sm:top-8">
                    <Logo className="h-12 w-12 sm:h-16 sm:w-16" />
                </div>
                <span className="absolute right-6 top-7 font-mono text-[0.65rem] uppercase tracking-[0.28em] text-muted sm:right-8 sm:top-10">
                    Digital card
                </span>

                <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-6 text-center">
                    <span data-pt-label className="block font-display text-[clamp(3rem,12vw,9rem)] uppercase leading-[0.95] tracking-tight text-text" />
                    <span data-flip-rule className="block h-[3px] w-24 bg-gold sm:w-28" />
                </div>

                <div className="trim-thin absolute inset-x-6 bottom-6 sm:inset-x-8 sm:bottom-8" />

                {/* Face shading: darker while the card is angled away from the viewer. */}
                <div data-flip-shade className="absolute inset-0 bg-scrim" style={{ opacity: 0 }} />
            </div>
        </div>
    );
}

const parts = (root) => ({
    stage: root.querySelector('[data-flip-stage]'),
    card: root.querySelector('[data-flip-card]'),
    shade: root.querySelector('[data-flip-shade]'),
    back: root.querySelector('[data-flip-back]'),
    rule: root.querySelector('[data-flip-rule]'),
});

function cover(root) {
    const { stage, card, shade, back, rule } = parts(root);
    const w = root.clientWidth || window.innerWidth;
    // Narrow screens need a shorter perspective or the flip reads flat.
    gsap.set(stage, { perspective: Math.max(1000, Math.min(1600, Math.round(w * 1.4))) });

    return (
        gsap
            .timeline()
            // From-state (the DOM is reused).
            .set(card, { transformOrigin: '50% 50%', rotationY: 90, rotationX: 6, z: -420, scale: 0.92 })
            .set(shade, { opacity: 0.65 })
            .set(back, { opacity: 0 })
            .set(rule, { scaleX: 0, transformOrigin: 'center' })
            .to(card, { rotationY: 0, rotationX: 0, z: 0, scale: 1, duration: DURATION, ease: 'power3.out' }, 0)
            .to(shade, { opacity: 0, duration: DURATION * 0.8, ease: 'power2.out' }, 0)
            .to(back, { opacity: 1, duration: DURATION, ease: 'power1.in' }, 0)
            .to(rule, { scaleX: 1, duration: 0.35, ease: 'power2.out' }, 0.5)
    );
}

function reveal(root) {
    const { card, shade, back } = parts(root);
    return gsap
        .timeline()
        .to(card, { rotationY: -90, rotationX: -4, z: -360, scale: 0.94, duration: 0.75, ease: 'power3.in' }, 0)
        .to(shade, { opacity: 0.7, duration: 0.75, ease: 'power2.in' }, 0)
        .to(back, { opacity: 0, duration: 0.6, ease: 'power2.out' }, 0.15);
}

export default { name: 'flip', Layer, cover, reveal };
