import { gsap } from '@/lib/gsap';

// "Tiles" — /achievements-gallery. A trophy wall of square tiles that flips
// over in a depth wave radiating from the clicked link; reveal flips them
// onward in a wave radiating outward from the centre.

const COUNT = 24; // 3×6 on mobile, 6×4 from md — same 24 elements
// A few fixed tiles carry a tiny plaque mark (gold / purple).
const MARKS = { 4: 'gold', 9: 'purple', 14: 'gold', 19: 'purple' };

const TILE_BASE =
    'relative -m-px border border-line/40 [backface-visibility:hidden] will-change-transform';

function Tile({ i }) {
    // Subtle alternation (checker-ish on both layouts).
    const tone = (i + Math.floor(i / 6)) % 2 === 0 ? 'bg-elev' : 'bg-surface';
    const mark = MARKS[i];
    return (
        <div data-pt-tile className={`${TILE_BASE} ${tone}`}>
            {mark === 'gold' && (
                <span aria-hidden="true" className="absolute bottom-3 right-3 h-2 w-5 rounded-[1px] border border-gold/80" />
            )}
            {mark === 'purple' && (
                <span aria-hidden="true" className="absolute left-3 top-3 h-2 w-5 rounded-[1px] border border-purple-bright/80" />
            )}
        </div>
    );
}

function Layer() {
    return (
        <div className="absolute inset-0">
            <div data-pt-backplate className="absolute inset-0 bg-bg opacity-0" />
            <div
                data-pt-grid
                className="absolute inset-0 grid grid-cols-3 grid-rows-6 [perspective:1400px] md:grid-cols-6 md:grid-rows-4"
            >
                {Array.from({ length: COUNT }, (_, i) => (
                    <Tile key={i} i={i} />
                ))}
            </div>
            <div
                data-pt-labelwrap
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 opacity-0"
            >
                <span
                    data-pt-label
                    className="block text-center font-display text-[clamp(3rem,12vw,9rem)] uppercase leading-[0.95] text-text"
                />
                <span data-pt-rule aria-hidden="true" className="mt-5 block h-[3px] w-24 bg-gold md:w-32" />
            </div>
        </div>
    );
}

// Tile centres in viewport px. Uses layout offsets (unaffected by the tiles'
// current 3D transforms) + the grid's rect, so it is accurate on replays.
function centres(root, tiles) {
    const grid = root.querySelector('[data-pt-grid]');
    const g = grid ? grid.getBoundingClientRect() : { left: 0, top: 0 };
    return tiles.map((t) => ({
        x: g.left + t.offsetLeft + t.offsetWidth / 2,
        y: g.top + t.offsetTop + t.offsetHeight / 2,
    }));
}

function waveDelays(points, from, span) {
    const d = points.map((p) => Math.hypot(p.x - from.x, p.y - from.y));
    const max = Math.max(...d, 1);
    return d.map((v) => (v / max) * span);
}

function parts(root) {
    return {
        tiles: Array.from(root.querySelectorAll('[data-pt-tile]')),
        backplate: root.querySelector('[data-pt-backplate]'),
        labelWrap: root.querySelector('[data-pt-labelwrap]'),
        rule: root.querySelector('[data-pt-rule]'),
    };
}

function viewportCentre() {
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

function cover(root, { origin } = {}) {
    const { tiles, backplate, labelWrap, rule } = parts(root);
    const from = origin && Number.isFinite(origin.x) && Number.isFinite(origin.y) ? origin : viewportCentre();
    const delays = waveDelays(centres(root, tiles), from, 0.45);

    const tl = gsap.timeline();
    tl.set(backplate, { opacity: 0 }, 0)
        .set(labelWrap, { opacity: 0, scale: 0.85 }, 0)
        .set(rule, { scaleX: 0, transformOrigin: '50% 50%' }, 0)
        .set(tiles, { rotationY: -180, z: -120, transformOrigin: '50% 50%' }, 0)
        .to(
            tiles,
            { rotationY: 0, z: 0, duration: 0.4, ease: 'power3.out', stagger: (i) => delays[i] },
            0
        )
        // Last ~15%: solid backplate under the tiles so no crack shows the page.
        .to(backplate, { opacity: 1, duration: 0.12, ease: 'none' }, 0.72)
        .to(labelWrap, { opacity: 1, scale: 1, duration: 0.32, ease: 'back.out(1.6)' }, 0.56)
        .to(rule, { scaleX: 1, duration: 0.3, ease: 'power3.out' }, 0.66);
    return tl;
}

function reveal(root) {
    const { tiles, backplate, labelWrap, rule } = parts(root);
    const delays = waveDelays(centres(root, tiles), viewportCentre(), 0.35);

    const tl = gsap.timeline();
    tl.set(backplate, { opacity: 1 }, 0)
        .set(labelWrap, { opacity: 1, scale: 1 }, 0)
        .set(rule, { scaleX: 1 }, 0)
        .set(tiles, { rotationY: 0, z: 0, transformOrigin: '50% 50%' }, 0)
        .to(labelWrap, { opacity: 0, scale: 0.92, duration: 0.2, ease: 'power2.in' }, 0)
        .set(backplate, { opacity: 0 }, 0.16)
        .to(
            tiles,
            { rotationY: 180, z: -120, duration: 0.38, ease: 'power2.in', stagger: (i) => delays[i] },
            0.16
        );
    return tl;
}

export default { name: 'tiles', Layer, cover, reveal };
