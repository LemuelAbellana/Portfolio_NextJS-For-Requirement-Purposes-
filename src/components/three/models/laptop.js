// The laptop of the Services → Projects bridge (sections/bridges/LaptopBridge.jsx).
// Plain module for MiniStage: build(THREE, scene, camera) → { object, update, dispose }.
//
// The pose is a pure function of state.progress (0..1, scrubbed by the bridge's ScrollTrigger)
// plus a small pointer tilt, so it reverses exactly on scroll-back. Every phase is eased.
//   0.00–0.42  flies in from depth on a curved path, lid closed, turning toward the viewer
//   0.16–0.50  the lid opens, the screen powers on, code lines scroll with progress
//   0.42–0.58  rests at the centre, inside the bridge's crop marks (pose at 0.5 = reduced-motion frame)
//   0.58–0.94  dives into the screen: squares up to the camera and comes at it until the screen
//              overfills the viewport, while the screen fades to the page colour (--bg) → hand-off

const W = 2.8; // width (x)
const D = 1.9; // depth of the base = height of the lid
const T = 0.08; // base thickness
const LT = 0.04; // lid thickness
const BEVEL = 0.018;
const SW = W - 0.22; // screen width
const SH = D - 0.24; // screen height
const OPEN = 108; // lid angle when fully open, degrees

const DEG = Math.PI / 180;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => v * v * (3 - 2 * v);
const range = (p, a, b) => smooth(clamp01((p - a) / (b - a)));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, k) => a + (b - a) * k;

// Rounded rectangle centred on x, spanning y0 → y1.
function roundedRect(THREE, w, y0, y1, r) {
    const s = new THREE.Shape();
    const x0 = -w / 2;
    const x1 = w / 2;
    s.moveTo(x0 + r, y0);
    s.lineTo(x1 - r, y0);
    s.quadraticCurveTo(x1, y0, x1, y0 + r);
    s.lineTo(x1, y1 - r);
    s.quadraticCurveTo(x1, y1, x1 - r, y1);
    s.lineTo(x0 + r, y1);
    s.quadraticCurveTo(x0, y1, x0, y1 - r);
    s.lineTo(x0, y0 + r);
    s.quadraticCurveTo(x0, y0, x0 + r, y0);
    return s;
}

function pill(ctx, x, y, w, h) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2);
    else ctx.rect(x, y, w, h);
    ctx.fill();
}

// "Code" screen: rows of softly glowing purple / gold bars on near-black. The row pitch divides
// the height, so the texture wraps seamlessly when its offset moves with progress.
function drawCode() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 640;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0b0a0f';
    ctx.fillRect(0, 0, c.width, c.height);
    const colors = ['#fdb927', '#9a6ae0', '#9a6ae0', '#cfccc4', '#6f6a80'];
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rows = 16;
    const pitch = c.height / rows;
    const h = pitch * 0.34;
    for (let i = 0; i < rows; i++) {
        const y = i * pitch + (pitch - h) / 2;
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#26232f';
        pill(ctx, 32, y, 30, h); // gutter "line number"
        if (i % 6 === 5) continue; // blank line between blocks
        const indent = [0, 1, 1, 2, 2, 1][i % 6];
        let x = 104 + indent * 56;
        const bars = 1 + Math.floor(rnd() * 3);
        for (let b = 0; b < bars && x < c.width - 110; b++) {
            const w = Math.min(60 + rnd() * 220, c.width - 72 - x);
            const col = colors[Math.floor(rnd() * colors.length)];
            ctx.fillStyle = col;
            ctx.shadowColor = col;
            ctx.shadowBlur = 14; // the soft glow
            pill(ctx, x, y, w, h);
            x += w + 22;
        }
    }
    return c;
}

// Keyboard deck: a grid of soft keys.
function drawKeys() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#101013';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#26262c';
    const cols = 14;
    const rows = 5;
    const gap = 6;
    const kw = (c.width - gap * (cols + 1)) / cols;
    const kh = (c.height - gap * (rows + 1)) / rows;
    const key = (x, y, w) => {
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, w, kh, 5);
        else ctx.rect(x, y, w, kh);
        ctx.fill();
    };
    for (let r = 0; r < rows; r++) {
        const y = gap + r * (kh + gap);
        for (let k = 0; k < cols; k++) {
            const x = gap + k * (kw + gap);
            if (r === rows - 1 && k > 4 && k <= 9) continue; // covered by the space bar
            key(x, y, r === rows - 1 && k === 4 ? kw * 6 + gap * 5 : kw);
        }
    }
    return c;
}

export default function build(THREE, scene, camera) {
    const metal = new THREE.MeshPhysicalMaterial({ color: '#1b1b1f', metalness: 0.85, roughness: 0.32, clearcoat: 0.4, clearcoatRoughness: 0.3 });
    const gold = new THREE.MeshPhysicalMaterial({ color: '#fdb927', metalness: 0.85, roughness: 0.25 });

    const screenTex = new THREE.CanvasTexture(drawCode());
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.wrapS = THREE.RepeatWrapping;
    screenTex.wrapT = THREE.RepeatWrapping;
    screenTex.anisotropy = 4;
    const keysTex = new THREE.CanvasTexture(drawKeys());
    keysTex.colorSpace = THREE.SRGBColorSpace;
    keysTex.anisotropy = 4;

    // Unlit + not tone mapped: the screen shows its exact colours (it "glows"), and the fade plane
    // lands on exactly the page colour.
    const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, color: '#000000', toneMapped: false });
    const fadeMat = new THREE.MeshBasicMaterial({ color: '#0a0a0a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const keysMat = new THREE.MeshStandardMaterial({ map: keysTex, roughness: 0.75, metalness: 0.2 });
    const padMat = new THREE.MeshStandardMaterial({ color: '#141418', roughness: 0.45, metalness: 0.4 });

    const extrude = { depth: 0, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 2, curveSegments: 5 };

    const root = new THREE.Group(); // flight position / rotation / fit scale
    const laptop = new THREE.Group(); // content, roughly centred on the root when open
    laptop.position.set(0, -0.9, 0.35);
    root.add(laptop);

    // Base: rounded slab lying flat, top surface at y = T + BEVEL.
    const baseGeo = new THREE.ExtrudeGeometry(roundedRect(THREE, W, -D / 2, D / 2, 0.14), { ...extrude, depth: T });
    baseGeo.rotateX(-Math.PI / 2);
    laptop.add(new THREE.Mesh(baseGeo, metal));
    const top = T + BEVEL;

    const deck = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.84, D * 0.4), keysMat);
    deck.rotation.x = -Math.PI / 2;
    deck.position.set(0, top + 0.002, -D / 2 + 0.2 + D * 0.2);
    laptop.add(deck);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.3, D * 0.26), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, top + 0.002, D / 2 - 0.12 - D * 0.13);
    laptop.add(pad);

    // Gold hinge barrel along the back edge.
    const hingeGeo = new THREE.CylinderGeometry(0.04, 0.04, W * 0.7, 16);
    hingeGeo.rotateZ(Math.PI / 2);
    const hinge = new THREE.Mesh(hingeGeo, gold);
    hinge.position.set(0, top, -D / 2);
    laptop.add(hinge);

    // Lid: pivot on the back edge. Built standing up (rotation.x = 0 ⇔ 90° open), screen facing +z.
    const lid = new THREE.Group();
    lid.position.set(0, top + 0.004, -D / 2);
    laptop.add(lid);
    const lidGeo = new THREE.ExtrudeGeometry(roundedRect(THREE, W, 0, D, 0.12), { ...extrude, depth: LT });
    lidGeo.translate(0, 0, -(LT + BEVEL)); // front face at z = 0
    lid.add(new THREE.Mesh(lidGeo, metal));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat);
    screen.position.set(0, D / 2 + 0.02, 0.004);
    lid.add(screen);
    // Fade plane just in front of the screen: its opacity takes the screen to the page colour.
    const fade = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), fadeMat);
    fade.position.set(0, D / 2 + 0.02, 0.008);
    fade.visible = false;
    fade.renderOrder = 1;
    lid.add(fade);

    scene.add(root);

    // The fade plane follows the theme's page colour.
    const syncBg = () => {
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
        if (bg) fadeMat.color.setStyle(bg);
    };
    syncBg();
    window.addEventListener('themechange', syncBg);

    const camZ = camera.position.z || 8;
    const halfTan = Math.tan(((camera.fov || 30) * DEG) / 2);
    const v = new THREE.Vector3();

    return {
        object: root,
        still: true,
        update(_t, _dt, state = {}) {
            const p = clamp01(state.progress ?? 0);
            const ptr = state.pointer || { x: 0, y: 0 };
            const aspect = camera.aspect || 1;

            // Fit: visible half extents on the z = 0 plane → model scale (smaller on phones).
            const halfH = camZ * halfTan;
            const halfW = halfH * aspect;
            // (Sized so the resting laptop sits inside the bridge's blueprint crop-mark frame.)
            const s = Math.min(1.2, (halfW * 2 * (aspect < 1 ? 0.79 : 0.72)) / W, (halfH * 2 * 0.47) / D);

            // Lid and screen.
            const open = OPEN * range(p, 0.16, 0.5);
            lid.rotation.x = (90 - open) * DEG;
            screenMat.color.setScalar(range(p, 0.24, 0.5)); // powers on as the lid opens
            screenTex.offset.y = -0.6 * p; // code scrolls with the scroll, never on its own

            // Flight in: quadratic curve from far upper-right, swinging left, landing at the centre.
            const f = easeInOut(clamp01(p / 0.42));
            const u = 1 - f;
            let x = u * u * halfW * 1.4 + 2 * u * f * -halfW * 0.55;
            let y = u * u * 1.8 + 2 * u * f * 0.8;
            let z = u * u * (aspect < 1 ? -8 : -16) + 2 * u * f * -5; // starts closer on phones, so it never looks tiny
            let ry = lerp(2.4, -0.32, f) + 0.14 * range(p, 0.4, 0.6); // turns to face the viewer
            let rx = lerp(0.75, 0.24, f);
            let rz = -0.3 * Math.sin(Math.PI * f); // banks along the curve

            // Pointer tilt, only while resting.
            const w = range(p, 0.3, 0.45) * (1 - range(p, 0.55, 0.66));
            ry += ptr.x * 10 * DEG * w;
            rx -= ptr.y * 7 * DEG * w;

            // Dive into the screen.
            const align = range(p, 0.58, 0.8);
            const dive = range(p, 0.6, 0.94);
            if (align > 0 || dive > 0) {
                // Squared up: root tilt cancels the lid's lean, so the screen faces the camera exactly.
                const rxDive = (open - 90) * DEG;
                root.position.set(0, 0, 0);
                root.rotation.set(rxDive, 0, 0);
                root.scale.setScalar(s);
                root.updateMatrixWorld(true);
                fade.getWorldPosition(v); // screen centre relative to the root, in that orientation
                // Distance at which the screen overfills the viewport both ways (10% margin).
                const dEnd = Math.min(SH * s, (SW * s) / aspect) / (2 * halfTan) / 1.1;
                const dStart = Math.max(dEnd + 0.01, camZ - z - v.z);
                rx = lerp(rx, rxDive, align);
                ry = lerp(ry, 0, align);
                rz = lerp(rz, 0, align);
                // Eased in 1/distance, so the apparent size grows evenly (no lurch at the end).
                const dist = 1 / lerp(1 / dStart, 1 / dEnd, dive);
                x = lerp(x, -v.x, dive);
                y = lerp(y, -v.y, dive);
                z = camZ - dist - v.z;
            }

            const o = range(p, 0.8, 0.94);
            fadeMat.opacity = o;
            fade.visible = o > 0.001;

            root.scale.setScalar(s);
            root.position.set(x, y, z);
            root.rotation.set(rx, ry, rz);
        },
        dispose() {
            window.removeEventListener('themechange', syncBg);
            screenTex.dispose();
            keysTex.dispose();
        },
    };
}
