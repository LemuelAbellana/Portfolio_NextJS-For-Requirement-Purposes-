// "Got a project? Let's talk." — the paper plane that carries the message.
// Plain module for MiniStage: build(THREE, scene, camera, flight) → { object, update }.
//
// The stage is a viewport-sized sticky canvas over the Contact section, so the plane can fly
// between real DOM anchors. Everything is driven by the shared `flight` object (written by
// GSAP in ContactSection, read here each frame):
//   approach 0..1  swoops in from the left to the start of the gold ink line under "Let's talk."
//   write    0..1  rides the tip of that line while it draws (the SVG line is its trail)
//   glide    0..1  dives down and lands on the launch pad beside the Send button
//   launch   0..1  on a successful send it takes off up-right into the distance and fades
//   appear   0..1  fades it back onto the pad for "Send another"
//   measure() → { w, h, line: [{x, y}], dock: {x, y} } in stage px (x right, y down), or null.
// Paths are built in stage pixels around the live anchors and mapped to world units at z = 0,
// so the plane stays glued to the layout on any screen size while the page scrolls.

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => v * v * (3 - 2 * v);
const range = (p, a, b) => clamp01((p - a) / (b - a));
const TILT = (10 * Math.PI) / 180;
const REST_HEADING = 0.06; // a slight nose-up while parked
const PLANE_LEN = 2.05; // model length in world units (nose 1.1 → tail -0.95)
const TRAIL = 18; // trail samples
const STEP_S = 0.03; // path param between trail samples (path runs 0..3)
const STEP_L = 0.02; // launch param between trail samples (launch runs 0..1)

const bez2 = (a, b, c, u) => {
    const v = 1 - u;
    return {
        x: v * v * a.x + 2 * v * u * b.x + u * u * c.x,
        y: v * v * a.y + 2 * v * u * b.y + u * u * c.y,
        z: v * v * (a.z || 0) + 2 * v * u * (b.z || 0) + u * u * (c.z || 0),
    };
};
const bez3 = (a, b, c, d, u) => {
    const v = 1 - u;
    const k0 = v * v * v;
    const k1 = 3 * v * v * u;
    const k2 = 3 * v * u * u;
    const k3 = u * u * u;
    return {
        x: k0 * a.x + k1 * b.x + k2 * c.x + k3 * d.x,
        y: k0 * a.y + k1 * b.y + k2 * c.y + k3 * d.y,
        z: 0,
    };
};
const dir = (a, b) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    return { x: dx / l, y: dy / l };
};

export default function build(THREE, scene, camera, flight = {}) {
    // Nose along +x. Two wings meeting at the spine and two keel halves hanging under it.
    const N = [1.1, 0, 0];
    const T = [-0.85, 0.02, 0];
    const L = [-0.95, 0.13, 0.62];
    const R = [-0.95, 0.13, -0.62];
    const KL = [-0.8, -0.26, 0.025];
    const KR = [-0.8, -0.26, -0.025];
    const tris = [N, T, L, N, R, T, N, KL, T, N, T, KR];
    const paperGeo = new THREE.BufferGeometry();
    paperGeo.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
    paperGeo.computeVertexNormals();
    const edgeGeo = new THREE.EdgesGeometry(paperGeo, 1);

    const paper = new THREE.MeshPhysicalMaterial({
        color: '#e9e6df',
        roughness: 0.65,
        metalness: 0,
        side: THREE.DoubleSide,
        flatShading: true,
        transparent: true,
    });
    const edges = new THREE.LineBasicMaterial({ color: '#fdb927', transparent: true });

    const body = new THREE.Group(); // roll (shows the wings to the camera) + bank + pointer
    body.add(new THREE.Mesh(paperGeo, paper), new THREE.LineSegments(edgeGeo, edges));
    const plane = new THREE.Group(); // position along the path + nose heading + pointer yaw
    plane.add(body);

    // Trail: a tapered ribbon through earlier points of the path, gold fading to nothing.
    const verts = (TRAIL + 1) * 2;
    const trailPos = new THREE.BufferAttribute(new Float32Array(verts * 3), 3);
    trailPos.setUsage(THREE.DynamicDrawUsage);
    const trailCol = new THREE.BufferAttribute(new Float32Array(verts * 4), 4);
    trailCol.setUsage(THREE.DynamicDrawUsage);
    const index = [];
    for (let i = 0; i < TRAIL; i++) {
        const a = i * 2;
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', trailPos);
    trailGeo.setAttribute('color', trailCol);
    trailGeo.setIndex(index);
    const trailMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const trail = new THREE.Mesh(trailGeo, trailMat);
    trail.frustumCulled = false;
    const goldLin = new THREE.Color('#fdb927'); // linear working space, as vertex colours expect

    const root = new THREE.Group();
    root.add(trail, plane);
    scene.add(root);

    // Visible half-height in world units at z = 0.
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;

    let A = null; // this frame's anchors (stage px)

    const linePt = (u) => {
        const pts = A.line;
        const n = pts.length - 1;
        const f = clamp01(u) * n;
        const i = Math.min(n - 1, Math.floor(f));
        const r = f - i;
        return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * r, y: pts[i].y + (pts[i + 1].y - pts[i].y) * r, z: 0 };
    };

    // s: 0..1 approach, 1..2 on the ink line (ink = 1: the SVG is the trail there), 2..3 glide to the pad.
    const pathAt = (s) => {
        const { w, h, line, dock } = A;
        const L0 = line[0];
        const Ln = line[line.length - 1];
        if (s <= 1) {
            const t0 = dir(L0, line[1]);
            const start = { x: -0.14 * w, y: L0.y - 0.3 * h, z: 1.2 };
            const c = { x: L0.x - t0.x * 0.22 * w, y: L0.y - t0.y * 0.22 * w, z: 0.3 };
            return { ...bez2(start, c, { x: L0.x, y: L0.y, z: 0 }, clamp01(s)), ink: 0 };
        }
        if (s <= 2) return { ...linePt(s - 1), ink: 1 };
        const t1 = dir(line[line.length - 2], Ln);
        const c1 = { x: Ln.x + t1.x * 0.14 * w, y: Ln.y + t1.y * 0.14 * w };
        const c2 = { x: dock.x - 0.18 * w, y: dock.y - 0.12 * h }; // comes in from the left, nose toward the launch
        return { ...bez3(Ln, c1, c2, dock, clamp01(s - 2)), ink: 0 };
    };

    // Take-off from the pad: a short flat run, then a climb up-right and away into depth.
    const launchAt = (u) => {
        const { w, h, dock } = A;
        const c = { x: dock.x + 0.32 * w, y: dock.y + 0.02 * h, z: -0.5 };
        const end = { x: dock.x + 1.1 * w, y: dock.y - 0.9 * h, z: -4 };
        return { ...bez2({ x: dock.x, y: dock.y, z: 0 }, c, end, clamp01(u)), ink: 0 };
    };

    const toWorld = (p) => {
        const hw = halfH * (A.w / A.h);
        return { x: ((p.x / A.w) * 2 - 1) * hw, y: (1 - (p.y / A.h) * 2) * halfH, z: p.z || 0 };
    };

    const cur = { pitch: REST_HEADING, yaw: 0, bank: 0, px: 0, py: 0 };
    let face = 0; // target yaw: 0 facing right, π facing left (kept while moving vertically)
    let first = true;

    return {
        object: root,
        update(t = 0, dt = 0, { pointer = { x: 0, y: 0 } } = {}) {
            dt = Math.min(dt || 0, 0.05);
            A = typeof flight.measure === 'function' ? flight.measure() : null;
            if (!A || !A.w || !A.h || !A.line || A.line.length < 2 || !A.dock) {
                root.visible = false;
                return;
            }

            const launch = clamp01(flight.launch || 0);
            const appear = clamp01(flight.appear ?? 1);
            const s = Math.min(3, (flight.approach || 0) + (flight.write || 0) + (flight.glide || 0));
            const flying = launch > 0;
            const at = flying ? launchAt : pathAt;
            const u = flying ? launch : s;
            const max = flying ? 1 : 3;
            const step = flying ? STEP_L : STEP_S;

            // 1 when parked on the pad (and not launching): idle breathing + pointer tilt live here.
            const landed = flying ? 0 : smooth(range(s, 2.72, 3));
            const alpha = smooth(range(s, 0.05, 0.4)) * (1 - smooth(range(launch, 0.65, 1))) * appear;
            root.visible = alpha > 0.002;
            if (!root.visible) return;

            // Nose follows the path tangent. Moving left, the plane turns around (yaw π) instead of
            // flying backwards; it always faces right when parked or taking off. Pitch eases level
            // as it touches down.
            const e = flying ? 0.003 : 0.006;
            const a = toWorld(at(Math.max(0, u - e)));
            const b = toWorld(at(Math.min(max, u + e)));
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const moving = Math.hypot(dx, dy) > 1e-4;
            if (dx > 1e-4) face = 0;
            else if (dx < -1e-4) face = Math.PI;
            if (flying || landed > 0.5) face = 0;
            let pitch = moving ? Math.min(1.1, Math.max(-0.9, Math.atan2(dy, Math.abs(dx)))) : REST_HEADING;
            pitch += (REST_HEADING - pitch) * landed;

            const k = first ? 1 : 1 - Math.exp(-dt * 6);
            const kTurn = first ? 1 : 1 - Math.exp(-dt * 4);
            const bank = Math.max(-0.45, Math.min(0.45, (pitch - cur.pitch) * 2.5));
            cur.pitch += (pitch - cur.pitch) * k;
            cur.yaw += (face - cur.yaw) * kTurn;
            cur.bank += (bank - cur.bank) * k;
            cur.px += ((pointer.x || 0) * TILT * landed - cur.px) * k;
            cur.py += ((pointer.y || 0) * TILT * landed - cur.py) * k;
            first = false;

            // Position in px: a 3px breath while parked, a small drop-in when it reappears.
            const p = at(u);
            const unitPx = A.h / (2 * halfH);
            const pos = toWorld({ x: p.x, y: p.y + Math.sin(t * 1.3) * 3 * landed - (1 - appear) * 24, z: p.z });
            const targetPx = Math.min(116, Math.max(60, A.w * 0.075));
            plane.position.set(pos.x, pos.y, pos.z);
            plane.scale.setScalar(targetPx / (PLANE_LEN * unitPx));
            // Euler XYZ: pitch (z) first, then the turn (y), so "nose up" survives the turn. The roll
            // flips sign with the turn so the wings' top always faces the camera.
            plane.rotation.set(0, cur.yaw - cur.px, cur.pitch + cur.py * 0.6 + Math.sin(t * 1.3 + 0.8) * 0.03 * landed);
            body.rotation.x = (0.6 + cur.bank) * Math.cos(cur.yaw) - cur.py * 0.5 + Math.sin(t * 0.9) * 0.05 * landed;

            paper.opacity = alpha;
            edges.opacity = alpha;

            // Trail through earlier path points: hidden on the ink line (the SVG is the trail
            // there) and while parked.
            const pts = [];
            for (let i = 0; i <= TRAIL; i++) {
                const q = at(Math.max(0, u - i * step));
                pts.push({ ...toWorld(q), ink: q.ink });
            }
            const halfW = 1.1 / unitPx; // ≈ 2.2px wide at the head
            const trailAlpha = alpha * (1 - landed);
            let nx = 0;
            let ny = 1;
            for (let i = 0; i <= TRAIL; i++) {
                const ahead = pts[Math.max(i - 1, 0)];
                const behind = pts[Math.min(i + 1, TRAIL)];
                const ddx = ahead.x - behind.x;
                const ddy = ahead.y - behind.y;
                const len = Math.hypot(ddx, ddy);
                if (len > 1e-5) {
                    nx = -ddy / len;
                    ny = ddx / len;
                }
                const f = 1 - i / TRAIL;
                const w = halfW * f;
                const sp = pts[i];
                trailPos.setXYZ(i * 2, sp.x + nx * w, sp.y + ny * w, sp.z);
                trailPos.setXYZ(i * 2 + 1, sp.x - nx * w, sp.y - ny * w, sp.z);
                const al = sp.ink ? 0 : 0.5 * f * f * trailAlpha;
                trailCol.setXYZW(i * 2, goldLin.r, goldLin.g, goldLin.b, al);
                trailCol.setXYZW(i * 2 + 1, goldLin.r, goldLin.g, goldLin.b, al);
            }
            trailPos.needsUpdate = true;
            trailCol.needsUpdate = true;
        },
    };
}
