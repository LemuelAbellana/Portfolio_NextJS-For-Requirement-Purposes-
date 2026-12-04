import { gsap } from '@/lib/gsap';

// "Blinds" (/leadership): horizontal slats flip shut on X top→bottom like Venetian blinds,
// then keep turning onward to open onto the new page.

const SLATS = 7;
// Slats whose face carries a thin accent hairline along its top edge.
const HAIRLINE = { 2: 'bg-gold/70', 5: 'bg-purple-bright/80' };

function Layer() {
    return (
        <div data-pt-blinds className="absolute inset-0">
            {Array.from({ length: SLATS }, (_, i) => (
                // Each slat gets its own perspective row so every slat has identical, unskewed depth.
                // Rows overlap the next by 2px (later rows paint on top) so no cracks show.
                <div
                    key={i}
                    className="absolute inset-x-0 [perspective:1200px]"
                    style={{ top: `${(i * 100) / SLATS}%`, height: `calc(${100 / SLATS}% + 2px)` }}
                >
                    <div
                        data-slat
                        className={`absolute inset-0 will-change-transform [backface-visibility:hidden] ${
                            i % 2 ? 'bg-bg' : 'bg-elev'
                        }`}
                        style={{ transform: 'rotateX(-90deg)' }}
                    >
                        {HAIRLINE[i] && <div className={`absolute inset-x-0 top-0 h-px ${HAIRLINE[i]}`} />}
                    </div>
                </div>
            ))}

            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
                <div className="overflow-hidden pb-[0.06em]">
                    <div
                        data-pt-label
                        className="font-display uppercase text-[clamp(3rem,12vw,9rem)] leading-[0.95] text-text will-change-transform"
                        style={{ transform: 'translateY(110%)' }}
                    />
                </div>
                <div
                    data-blinds-rule
                    className="mt-5 h-[3px] w-20 origin-left bg-gold will-change-transform sm:w-28"
                    style={{ transform: 'scaleX(0)' }}
                />
            </div>
        </div>
    );
}

const parts = (root) => {
    const el = root.querySelector('[data-pt-blinds]') ?? root;
    return {
        slats: el.querySelectorAll('[data-slat]'),
        label: el.querySelector('[data-pt-label]'),
        rule: el.querySelector('[data-blinds-rule]'),
    };
};

function cover(root) {
    const { slats, label, rule } = parts(root);
    return gsap
        .timeline()
        .set(slats, { rotateX: -90, transformOrigin: '50% 0%' })
        .set(label, { y: 0, yPercent: 110 }) // y:0 drops the px offset GSAP parses from the inline translateY
        .set(rule, { scaleX: 0, transformOrigin: '0% 50%' })
        .to(slats, { rotateX: 0, duration: 0.5, ease: 'power3.inOut', stagger: 0.06 }, 0)
        // ~60% of the slats are shut by now
        .to(label, { yPercent: 0, duration: 0.42, ease: 'power3.out' }, 0.46)
        .to(rule, { scaleX: 1, duration: 0.35, ease: 'power2.out' }, 0.6);
}

function reveal(root) {
    const { slats, label, rule } = parts(root);
    return gsap
        .timeline()
        .set(slats, { transformOrigin: '50% 100%' }) // slats are flat here, so the origin swap doesn't jump
        .to(label, { yPercent: -110, duration: 0.3, ease: 'power3.in' }, 0)
        .to(rule, { scaleX: 0, transformOrigin: '100% 50%', duration: 0.25, ease: 'power2.in' }, 0)
        .to(slats, { rotateX: 90, duration: 0.5, ease: 'power3.inOut', stagger: 0.06 }, 0.2);
}

export default { name: 'blinds', Layer, cover, reveal };
