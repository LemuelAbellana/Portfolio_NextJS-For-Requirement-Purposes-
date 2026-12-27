import { gsap } from '@/lib/gsap';

// "Portal" (/ask, / and everything else): a framed plane flies in from deep Z and settles
// over the page; on reveal it flies past the camera like walking through a doorway.

function Layer() {
    return (
        <div data-pt-portal className="absolute inset-0 [perspective:1200px]">
            {/* Solid backplate: guarantees full coverage before the plane fully arrives. */}
            <div data-portal-back className="absolute inset-0 bg-bg" style={{ opacity: 0 }} />

            <div
                data-portal-plane
                className="absolute inset-0 overflow-hidden bg-bg will-change-transform [backface-visibility:hidden]"
                style={{ opacity: 0 }}
            >
                <div
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                        background:
                            'radial-gradient(55% 50% at 50% 50%, color-mix(in srgb, var(--purple-bright) 26%, transparent), transparent 72%)',
                    }}
                />
                <div aria-hidden className="absolute inset-4 rounded-[20px] border border-gold/50 sm:inset-6 sm:rounded-[28px]" />

                <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
                    <div
                        data-pt-label
                        className="font-display uppercase text-[clamp(3rem,12vw,9rem)] leading-[0.95] text-text will-change-transform"
                        style={{ opacity: 0 }}
                    />
                    <div data-portal-rule className="mt-5 h-[3px] w-20 bg-gold sm:w-28" style={{ transform: 'scaleX(0)' }} />
                </div>
            </div>
        </div>
    );
}

const parts = (root) => {
    const el = root.querySelector('[data-pt-portal]') ?? root;
    return {
        back: el.querySelector('[data-portal-back]'),
        plane: el.querySelector('[data-portal-plane]'),
        label: el.querySelector('[data-pt-label]'),
        rule: el.querySelector('[data-portal-rule]'),
    };
};

function cover(root) {
    const { back, plane, label, rule } = parts(root);
    const blur = window.innerWidth < 1024 ? 0 : 8; // blurring big type is slow on phones
    return gsap
        .timeline()
        .set(back, { opacity: 0 })
        .set(plane, { z: -1600, rotateX: 12, opacity: 0, transformOrigin: '50% 50%' })
        .set(label, { scale: 0.6, opacity: 0, filter: `blur(${blur}px)` })
        .set(rule, { scaleX: 0 })
        .to(plane, { z: 0, rotateX: 0, opacity: 1, duration: 0.85, ease: 'expo.out' }, 0)
        .to(label, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.6, ease: 'power3.out' }, 0.18)
        .to(rule, { scaleX: 1, duration: 0.35, ease: 'power2.out' }, 0.5)
        // last ~25% of the cover: solid backplate fades in underneath
        .to(back, { opacity: 1, duration: 0.22, ease: 'none' }, 0.63);
}

function reveal(root) {
    const { back, plane } = parts(root);
    return gsap
        .timeline()
        .to(plane, { z: 600, duration: 0.8, ease: 'power2.in' }, 0)
        .to(plane, { opacity: 0, duration: 0.45, ease: 'power2.in' }, 0.35)
        .to(back, { opacity: 0, duration: 0.5, ease: 'power1.inOut' }, 0.15);
}

export default { name: 'portal', Layer, cover, reveal };
