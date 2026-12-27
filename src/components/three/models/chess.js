// The chessboard flight of the Achievements → Experience bridge (sections/bridges/LeadBridge.jsx).
// Plain module for MiniStage: build(THREE, scene, camera) → { object, update, dispose }.
//
// The pose is a pure function of state.progress (0..1, scrubbed by the bridge's ScrollTrigger) plus a
// small pointer nudge on the camera, so it reverses exactly on scroll-back. Every phase is eased.
//   0.00–0.40  the camera swings round to a 3/4 view while the 8×8 board rises tile by tile in a
//              diagonal wave (a1 → h8) and a thin gold frame draws itself around it
//   0.26–0.38  the gold king glides down onto b1
//   0.39–0.68  it advances one square at a time along the diagonal b1 → g6 (rests on d3 around 0.5,
//              the reduced-motion frame), leaving a purple trail on the squares it has left
//   0.70–0.98  the camera tilts up off the board while the tiles fold away (far rank first) and
//              everything fades out → an empty, transparent canvas = the page background (hand-off)
// Board colours come from the theme tokens (--surface / --line / --muted / --purple-bright) and
// follow the `themechange` event, so the board sits on the page in light and dark mode.

const S = 0.5; // tile size
const GAP = 0.014; // hairline between tiles (the page shows through)
const TH = 0.1; // tile thickness
const KING_SCALE = 0.4;
const FILES = 'abcdefgh';
const DEG = Math.PI / 180;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => v * v * (3 - 2 * v);
const range = (p, a, b) => smooth(clamp01((p - a) / (b - a)));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const sineInOut = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

// Squares the king occupies and the progress at which it lands on each. The first is the glide-in,
// each later one is a single diagonal step lasting STEP and ending at `at`. Shared with the bridge's
// notation readout so the DOM and the 3D stay in step.
export const MOVES = [
    { sq: 'b1', at: 0.38 },
    { sq: 'c2', at: 0.43 },
    { sq: 'd3', at: 0.48 },
    { sq: 'e4', at: 0.58 },
    { sq: 'f5', at: 0.63 },
    { sq: 'g6', at: 0.68 },
];
const GLIDE_FROM = 0.26;
const STEP = 0.04;

/** Index of the square the king stands on (or last left) at progress p; -1 before it lands. */
export const moveAt = (p) => MOVES.reduce((n, m) => (p >= m.at ? n + 1 : n), 0) - 1;

const fileOf = (sq) => FILES.indexOf(sq[0]);
const rankOf = (sq) => Number(sq[1]) - 1;
const tileX = (i) => (i - 3.5) * S;
const tileZ = (j) => (3.5 - j) * S; // rank 1 nearest the camera
const sqPos = (sq) => ({ x: tileX(fileOf(sq)), z: tileZ(rankOf(sq)) });

// King lathe profile: [radius, height] from the base up to the top pole.
const KING = [
    [0, 0], [0.6, 0], [0.62, 0.05], [0.58, 0.12], [0.5, 0.17], [0.52, 0.23], [0.44, 0.29], // base + foot ring
    [0.34, 0.38], [0.28, 0.6], [0.24, 0.9], [0.22, 1.15], // body
    [0.34, 1.2], [0.36, 1.25], [0.3, 1.3], [0.22, 1.34], // collar
    [0.25, 1.48], [0.33, 1.66], [0.38, 1.76], [0.36, 1.8], // crown flare
    [0.26, 1.84], [0.14, 1.88], [0, 1.9], // crown top
];

// Where the king is at progress p: position on the board, hop height, lean and fade-in.
function kingPose(p) {
    const start = sqPos(MOVES[0].sq);
    const glideTo = MOVES[0].at;
    if (p < glideTo) {
        // Glide down onto the first square from up-left, on a soft arc that lands with no speed.
        const t = clamp01((p - GLIDE_FROM) / (glideTo - GLIDE_FROM));
        const e = easeOut(t);
        return {
            x: lerp(start.x - 1.7, start.x, e),
            z: lerp(start.z + 0.5, start.z, e),
            y: 1.9 * (1 - e) * (1 - e),
            yaw: -0.5 * (1 - e),
            hop: 0,
            dx: 0,
            dz: 0,
            alpha: smooth(clamp01(t / 0.45)),
        };
    }
    for (let k = 1; k < MOVES.length; k++) {
        const end = MOVES[k].at;
        if (p >= end) continue;
        const from = sqPos(MOVES[k - 1].sq);
        if (p <= end - STEP) return { ...from, y: 0, yaw: 0, hop: 0, dx: 0, dz: 0, alpha: 1 };
        const to = sqPos(MOVES[k].sq);
        const t = clamp01((p - (end - STEP)) / STEP);
        const e = easeInOut(t);
        const len = Math.hypot(to.x - from.x, to.z - from.z) || 1;
        const hop = Math.sin(Math.PI * t);
        return { x: lerp(from.x, to.x, e), z: lerp(from.z, to.z, e), y: 0.2 * hop, yaw: 0, hop, dx: (to.x - from.x) / len, dz: (to.z - from.z) / len, alpha: 1 };
    }
    return { ...sqPos(MOVES[MOVES.length - 1].sq), y: 0, yaw: 0, hop: 0, dx: 0, dz: 0, alpha: 1 };
}

export default function build(THREE, scene, camera) {
    const transparent = true; // everything fades out at the hand-off
    const gold = () =>
        new THREE.MeshPhysicalMaterial({ color: '#fdb927', metalness: 0.85, roughness: 0.25, clearcoat: 0.5, clearcoatRoughness: 0.2, transparent });
    const kingMat = gold();
    const frameMat = gold();
    const tileDark = new THREE.MeshStandardMaterial({ color: '#262626', metalness: 0.15, roughness: 0.55, transparent });
    const tileLight = new THREE.MeshStandardMaterial({ color: '#161616', metalness: 0.15, roughness: 0.55, transparent });
    const trailMat = new THREE.MeshBasicMaterial({ color: '#7a4cc2', transparent, opacity: 0.9, toneMapped: false });

    const root = new THREE.Group();
    const board = new THREE.Group();
    root.add(board);

    // 64 tiles (shared geometry), each with its own wave delay along the a1 → h8 diagonal.
    const tileGeo = new THREE.BoxGeometry(S - GAP, TH, S - GAP);
    const tiles = [];
    for (let j = 0; j < 8; j++) {
        for (let i = 0; i < 8; i++) {
            const mesh = new THREE.Mesh(tileGeo, (i + j) % 2 === 0 ? tileDark : tileLight);
            const d = (i + j) / 14;
            mesh.visible = false;
            board.add(mesh);
            tiles.push({ mesh, i, j, x: tileX(i), z: tileZ(j), d });
        }
    }
    const tileAt = (sq) => tiles[rankOf(sq) * 8 + fileOf(sq)];

    // Purple trail markers sit on (and move with) the squares the king has left.
    const trailGeo = new THREE.PlaneGeometry(S * 0.6, S * 0.6);
    trailGeo.rotateX(-Math.PI / 2);
    const trail = MOVES.slice(0, -1).map((m, k) => {
        const mark = new THREE.Mesh(trailGeo, trailMat);
        mark.position.y = TH / 2 + 0.002;
        mark.renderOrder = 1;
        mark.visible = false;
        tileAt(m.sq).mesh.add(mark);
        return { mark, from: MOVES[k + 1].at - STEP };
    });

    // Thin gold frame that draws itself round the board, one side after another (a1 corner, clockwise).
    const M = 4 * S + 0.07; // half-extent of the frame's centre line
    const frameGeo = new THREE.BoxGeometry(2 * M + 0.03, 0.05, 0.03);
    frameGeo.translate(M, -0.025, 0); // grows from one corner (overlapping the corners by half its width)
    const frame = [
        { x: -M, z: M, ry: 0 },
        { x: M, z: M, ry: Math.PI / 2 },
        { x: M, z: -M, ry: Math.PI },
        { x: -M, z: -M, ry: -Math.PI / 2 },
    ].map((f) => {
        const side = new THREE.Mesh(frameGeo, frameMat);
        side.position.set(f.x, 0, f.z);
        side.rotation.y = f.ry;
        side.visible = false;
        board.add(side);
        return side;
    });

    // King: lathe body + a small cross, on a soft contact shadow.
    const king = new THREE.Group();
    const body = new THREE.Mesh(new THREE.LatheGeometry(KING.map(([x, y]) => new THREE.Vector2(x, y)), 32), kingMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), kingMat);
    crossV.position.y = 1.9 + 0.16;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.08), kingMat);
    crossH.position.y = 2.08;
    [body, crossV, crossH].forEach((m) => (m.renderOrder = 3));
    king.add(body, crossV, crossH);
    king.scale.setScalar(KING_SCALE);
    king.visible = false;
    board.add(king);

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = shadowCanvas.height = 64;
    const sctx = shadowCanvas.getContext('2d');
    const grad = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(0,0,0,0.55)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 64, 64);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    shadowTex.colorSpace = THREE.SRGBColorSpace;
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent, depthWrite: false, toneMapped: false });
    const shadowGeo = new THREE.PlaneGeometry(0.72, 0.72);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.renderOrder = 2;
    shadow.visible = false;
    board.add(shadow);

    scene.add(root);

    // Tile + trail colours follow the theme tokens; the darker token always takes the a1 squares.
    const syncTheme = () => {
        const css = getComputedStyle(document.documentElement);
        const read = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
        try {
            const a = new THREE.Color(read('--surface', '#161616'));
            const b = new THREE.Color(read('--line', '#262626')).lerp(new THREE.Color(read('--muted', '#a3a3a3')), 0.16);
            const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
            const [dark, light] = lum(a) <= lum(b) ? [a, b] : [b, a];
            tileDark.color.copy(dark);
            tileLight.color.copy(light);
            trailMat.color.setStyle(read('--purple-bright', '#7a4cc2'));
        } catch {
            /* keep the defaults if a token can't be parsed */
        }
    };
    syncTheme();
    window.addEventListener('themechange', syncTheme);

    const target = new THREE.Vector3();

    return {
        object: root,
        still: true,
        update(_t, _dt, { progress = 0, pointer = { x: 0, y: 0 } } = {}) {
            const p = clamp01(progress);
            root.visible = p > 0.01 && p < 0.985;
            if (!root.visible) return;

            // Hand-off: the whole board (and the king with it) fades to nothing.
            const fade = 1 - range(p, 0.82, 0.95);

            // Tiles: rise + half-flip in a diagonal wave, later fold away far rank first.
            for (const tile of tiles) {
                const a = clamp01((p - (0.02 + tile.d * 0.2)) / 0.13);
                const b = clamp01((p - (0.72 + (1 - tile.d) * 0.1)) / 0.13);
                const inE = easeOut(a);
                const outE = easeInOut(b);
                const s = inE * (1 - outE);
                tile.mesh.visible = s > 0.002;
                if (!tile.mesh.visible) continue;
                tile.mesh.position.set(tile.x, -TH / 2 - 0.7 * (1 - inE) - 0.5 * outE, tile.z);
                tile.mesh.rotation.x = -Math.PI * 0.5 * (1 - inE) + Math.PI * 0.5 * outE;
                tile.mesh.scale.setScalar(s);
            }
            tileDark.opacity = tileLight.opacity = fade;

            // Gold frame draws round, side by side.
            frame.forEach((side, k) => {
                const d = range(p, 0.08 + k * 0.06, 0.18 + k * 0.06);
                side.visible = d > 0.002;
                side.scale.x = Math.max(d, 0.002);
            });
            frameMat.opacity = fade;

            // Trail on each square the king has left.
            trail.forEach(({ mark, from }) => {
                const s = range(p, from + 0.004, from + 0.03);
                mark.visible = s > 0.002;
                mark.scale.setScalar(Math.max(s, 0.002));
            });
            trailMat.opacity = 0.9 * fade;

            // King.
            const k = kingPose(p);
            const kAlpha = k.alpha * (1 - range(p, 0.84, 0.95));
            king.visible = kAlpha > 0.01;
            king.position.set(k.x, k.y, k.z);
            const lean = 0.14 * k.hop;
            king.rotation.set(lean * k.dz, k.yaw, -lean * k.dx);
            kingMat.opacity = kAlpha;
            shadow.visible = king.visible;
            shadow.position.set(k.x, 0.006, k.z);
            shadow.scale.setScalar(1 + k.y * 0.6);
            shadowMat.opacity = kAlpha * clamp01(1 - k.y / 1.2);

            // Camera: swings to a 3/4 view, drifts a touch while the king walks, then tilts up and away.
            const aspect = camera.aspect || 1;
            const D = Math.min(24, Math.max(9.6, 10.5 / aspect)); // keep the whole board in frame on tall screens
            const enter = easeInOut(clamp01(p / 0.4));
            // (Barely tilts on phones: the next heading rises where the board would sink.)
            const tilt = sineInOut(clamp01((p - 0.7) / 0.28)) * (aspect < 1 ? 0.15 : 1);
            const el = (lerp(24, 40, enter) + pointer.y * 3) * DEG;
            const az = (lerp(-32, -14, enter) + 6 * range(p, 0.4, 0.7) + pointer.x * 4) * DEG;
            const baseY = 0.04 * D; // looking a little above the board sits it below the line of text
            camera.position.set(D * Math.cos(el) * Math.sin(az), baseY + D * Math.sin(el) + 0.1 * D * tilt, D * Math.cos(el) * Math.cos(az));
            target.set(0, baseY + 0.5 * D * tilt, 0);
            camera.lookAt(target);
        },
        dispose() {
            window.removeEventListener('themechange', syncTheme);
        },
    };
}
