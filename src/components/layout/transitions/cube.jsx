import { gsap } from '@/lib/gsap';

// "Cube" (/projects): the screen turns like a cube. The new face swings in from the right
// side wall, rotating about the cube's centre (half a screen-width behind the glass), so its
// leading corner comes toward the viewer mid-turn while the old page dims as it turns away.
// Reveal keeps turning the same way: the face exits as the left wall onto the new page.

const DURATION = 0.85;

function Layer() {
    return (
        <div data-cube-stage className="absolute inset-0" style={{ perspective: '1600px' }}>
            {/* The old page "turning away" into shadow. */}
            <div data-cube-dim className="absolute inset-0 bg-scrim" style={{ opacity: 0 }} />
            {/* Solid backplate: snaps in for the last ~10% so the cover is 100% opaque. */}
            <div data-cube-back className="absolute inset-0 bg-bg" style={{ opacity: 0 }} />

            <div data-cube-face className="absolute inset-0 overflow-hidden bg-elev will-change-transform [backface-visibility:hidden]">
                {/* Purple wash and gold → purple corner edge on the hinge (leading) side. */}
                <div
                    className="absolute inset-0"
                    style={{ background: 'radial-gradient(60% 70% at 0% 50%, color-mix(in srgb, var(--purple) 24%, transparent), transparent 72%)' }}
                />
                <span
                    className="absolute inset-y-0 left-0 w-[3px]"
                    style={{ background: 'linear-gradient(180deg, var(--gold), var(--purple-bright))' }}
                />

                <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-6 text-center">
                    <span data-pt-label className="block font-display text-[clamp(3rem,12vw,9rem)] uppercase leading-[0.95] tracking-tight text-text" />
                    <span data-cube-rule className="block h-px w-28 bg-gold" />
                </div>

                {/* Face shading: dark while angled away from the viewer, clear when flat. */}
                <div data-cube-shade className="absolute inset-0 bg-scrim" style={{ opacity: 0 }} />
            </div>
        </div>
    );
}

const parts = (root) => ({
    stage: root.querySelector('[data-cube-stage]'),
    face: root.querySelector('[data-cube-face]'),
    shade: root.querySelector('[data-cube-shade]'),
    dim: root.querySelector('[data-cube-dim]'),
    back: root.querySelector('[data-cube-back]'),
    rule: root.querySelector('[data-cube-rule]'),
});

function cover(root) {
    const { stage, face, shade, dim, back, rule } = parts(root);
    const w = root.clientWidth || window.innerWidth;
    // Narrow screens need a shorter perspective or the turn reads flat.
    gsap.set(stage, { perspective: Math.max(900, Math.round(w * 1.15)) });

    return (
        gsap
            .timeline()
            // From-state (the DOM is reused). The z-origin puts the pivot at the cube's centre.
            .set(face, { transformOrigin: `50% 50% ${-w / 2}px`, rotationY: 90 })
            .set(shade, { opacity: 0.6 })
            .set([dim, back], { opacity: 0 })
            .set(rule, { scaleX: 0, transformOrigin: 'left center' })
            .to(face, { rotationY: 0, duration: DURATION, ease: 'power3.inOut' }, 0)
            .to(shade, { opacity: 0, duration: DURATION, ease: 'power2.in' }, 0)
            .to(dim, { opacity: 1, duration: 0.7, ease: 'power2.in' }, 0)
            .to(back, { opacity: 1, duration: 0.08, ease: 'none' }, DURATION - 0.08)
            .to(rule, { scaleX: 1, duration: 0.35, ease: 'power2.out' }, 0.6)
    );
}

function reveal(root) {
    const { face, shade, dim, back } = parts(root);
    return gsap
        .timeline()
        .to(face, { rotationY: -90, duration: DURATION, ease: 'power3.inOut' }, 0)
        .to(shade, { opacity: 0.7, duration: DURATION, ease: 'power2.out' }, 0)
        .to(back, { opacity: 0, duration: 0.2, ease: 'none' }, 0)
        .to(dim, { opacity: 0, duration: 0.75, ease: 'power2.out' }, 0.1);
}

export default { name: 'cube', Layer, cover, reveal };
