// The gold trophy that flies through the Experience → Achievements bridge (TrophyBridge).
// Plain module for MiniStage: build(THREE, scene, camera) → { object, update, dispose }.
//
// Everything is a pure function of state.progress (0..1, scrubbed by the bridge through MiniStage's
// progressRef), so it reverses exactly on scroll-back. Phases overlap and are all smoothstep-eased:
//   0.02 – 0.46  rise   from below the frame on a gentle closing spiral, turning in to face you
//   0.04 – 0.32  light  its reflections come up with the bridge's spotlight ("out of the dark")
//   0.36 – 0.66  glint  turns a little to catch a light that sweeps across its front
//   0.30 – 0.78  sparks a few gold sparks orbit the cup once
//   0.66 – 0.98  exit   lifts up and toward the camera, out through the top of the frame
// 0.5 is the resting pose (MiniStage's single reduced-motion frame). Pointer: a small tilt while it
// rests. Scales down on narrow (portrait) viewports so it never touches the edges.

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => {
    const t = clamp01((v - a) / (b - a));
    return t * t * (3 - 2 * t);
};
const lerp = (a, b, k) => a + (b - a) * k;
const TAU = Math.PI * 2;
const TILT = (8 * Math.PI) / 180;
const SPARKS = 7;

export default function build(THREE, scene, camera) {
    const V = (x, y) => new THREE.Vector2(x, y);

    const gold = new THREE.MeshPhysicalMaterial({ color: '#fdb927', metalness: 0.85, roughness: 0.25, clearcoat: 0.5, clearcoatRoughness: 0.2 });
    const dark = new THREE.MeshPhysicalMaterial({ color: '#1b1b1f', metalness: 0.3, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 });
    const purple = new THREE.MeshPhysicalMaterial({ color: '#6b35b8', metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 });
    const spark = new THREE.MeshStandardMaterial({ color: '#fdb927', metalness: 0.6, roughness: 0.2, emissive: '#fdb927', emissiveIntensity: 0.6 });
    const lit = [gold, dark, purple];

    // Cup + stem + foot as one lathe. Foot and rim are explicit; the flowing stem → bowl is a spline.
    const flow = new THREE.SplineCurve([
        V(0.4, 0.09),
        V(0.2, 0.18),
        V(0.1, 0.32),
        V(0.085, 0.5),
        V(0.15, 0.6), // knot
        V(0.09, 0.69),
        V(0.12, 0.82),
        V(0.3, 0.96),
        V(0.52, 1.14),
        V(0.64, 1.4),
        V(0.69, 1.64),
        V(0.71, 1.82),
    ]).getPoints(15);
    const profile = [V(0, 0), V(0.46, 0), V(0.47, 0.035), V(0.44, 0.07), ...flow, V(0.74, 1.86), V(0.71, 1.89), V(0.66, 1.84), V(0, 1.6)];
    const cupGeo = new THREE.LatheGeometry(profile, 40);

    // Handles: open torus arcs on either side of the bowl.
    const handleGeo = new THREE.TorusGeometry(0.26, 0.04, 8, 18, Math.PI * 1.1);
    const handleR = new THREE.Mesh(handleGeo, gold);
    handleR.rotation.z = -Math.PI * 0.55;
    handleR.position.set(0.66, 1.42, 0);
    // Left handle: the same arc turned half way round y (a torus arc is symmetric in z), so it bulges to -x.
    const handleL = handleR.clone();
    handleL.rotation.set(0, Math.PI, -Math.PI * 0.55);
    handleL.position.x = -0.66;

    // Plinth: a square with a small bevel, extruded upwards; top face at y = 0.
    const PLINTH = 1.24;
    const PLINTH_H = 0.34;
    const BEVEL = 0.03;
    const sq = new THREE.Shape();
    sq.moveTo(-PLINTH / 2, -PLINTH / 2);
    sq.lineTo(PLINTH / 2, -PLINTH / 2);
    sq.lineTo(PLINTH / 2, PLINTH / 2);
    sq.lineTo(-PLINTH / 2, PLINTH / 2);
    sq.closePath();
    const plinthGeo = new THREE.ExtrudeGeometry(sq, {
        depth: PLINTH_H,
        bevelEnabled: true,
        bevelThickness: BEVEL,
        bevelSize: BEVEL,
        bevelSegments: 2,
        curveSegments: 1,
    });
    plinthGeo.rotateX(-Math.PI / 2); // extrusion now runs along +y
    plinthGeo.translate(0, -(PLINTH_H + BEVEL), 0);
    const bandGeo = new THREE.BoxGeometry(PLINTH + 2 * BEVEL + 0.016, 0.05, PLINTH + 2 * BEVEL + 0.016);
    const band = new THREE.Mesh(bandGeo, purple);
    band.position.y = -PLINTH_H / 2 - 0.02;

    const trophy = new THREE.Group(); // model space: plinth bottom ≈ -0.4, rim ≈ 1.89
    trophy.add(new THREE.Mesh(plinthGeo, dark), band, new THREE.Mesh(cupGeo, gold), handleR, handleL);
    trophy.position.y = -0.745; // centre the ~2.3-unit-tall model on the origin (bowl centre ≈ y 0.65)

    const spin = new THREE.Group(); // turn about the trophy's own axis
    spin.add(trophy);

    // Sparks orbit the bowl in their own (non-spinning) group, tipped so the ring reads in perspective.
    const sparkGeo = new THREE.OctahedronGeometry(0.055, 0);
    const sparks = Array.from({ length: SPARKS }, () => {
        const m = new THREE.Mesh(sparkGeo, spark);
        m.visible = false;
        return m;
    });
    const orbit = new THREE.Group();
    orbit.rotation.x = 0.22;
    orbit.add(...sparks);

    const root = new THREE.Group(); // flight path, scale, tilt
    root.add(spin, orbit);
    scene.add(root);

    // Lights: a warm spot from above (matches the bridge's DOM light cone) and a glint that sweeps past.
    const lights = new THREE.Group();
    const spot = new THREE.SpotLight('#ffd98a', 0, 0, 0.42, 0.7, 2);
    spot.position.set(0, 6.5, 2.5);
    const glint = new THREE.PointLight('#fff4dc', 0, 0, 2);
    lights.add(spot, spot.target, glint); // target stays at the origin
    scene.add(lights);

    return {
        object: root,
        update(t = 0, dt = 0, { progress = 0.5, pointer = { x: 0, y: 0 } } = {}) {
            const p = clamp01(progress);
            // Narrow (portrait) viewports: smaller model and tighter spiral; the vertical view is fixed (fov).
            const fit = Math.min(1, Math.max(0.68, camera.aspect || 1));

            const rise = smooth(0.02, 0.46, p);
            const light = smooth(0.04, 0.32, p);
            const turn = smooth(0.36, 0.66, p);
            const exit = smooth(0.66, 0.98, p);
            const hold = rise * (1 - exit); // weight of the resting extras (pointer tilt, breath)

            // Rise: a closing spiral (left → in front → right → centre) while climbing into frame.
            const th = (1 - rise) * Math.PI * 1.5;
            const r = 1.5 * (1 - rise) * fit;
            let x = Math.sin(th) * r;
            let y = lerp(-3.9, 0, 1 - (1 - rise) * (1 - rise)); // eased out, so the spiral happens in frame
            let z = -Math.cos(th) * r * 0.8;

            // Exit: accelerate up and toward the camera (smoothstep², so it also eases out at the end).
            y += 4.8 * exit * exit + Math.sin(t * 0.9) * 0.03 * hold;
            z += 2.6 * exit;

            root.position.set(x, y, z);
            root.scale.setScalar(0.95 * fit * (1 + 0.18 * exit));
            root.rotation.set(
                0.1 - 0.35 * exit - (pointer.y || 0) * TILT * hold,
                (pointer.x || 0) * TILT * hold,
                0.1 * Math.sin(th) * (1 - rise)
            );
            // Turns in during the rise (270°), a little more to catch the glint, then keeps turning as it leaves.
            spin.rotation.y = -(1 - rise) * TAU * 0.75 + 0.5 * turn + 0.9 * exit;

            // Out of the dark: reflections and the spot come up with the bridge's light.
            const env = lerp(0.3, 1, light);
            lit.forEach((m) => (m.envMapIntensity = env));
            spot.intensity = 70 * light * (1 - 0.6 * exit);
            // Glint: a light sweeping left → right across the front, brightest mid-sweep.
            glint.position.set(lerp(-3.2, 3.2, turn) * fit, 0.5, 2.4);
            glint.intensity = 10 * Math.sin(Math.PI * turn);

            // Sparks: one staggered orbit around the bowl, each swelling in and out.
            const life = clamp01((p - 0.3) / 0.48);
            sparks.forEach((m, i) => {
                const k = i / SPARKS;
                const li = clamp01((life - k * 0.15) / 0.85);
                const s = Math.sin(Math.PI * li);
                m.visible = s > 0.01;
                if (!m.visible) return;
                const a = k * TAU + li * TAU * (1 + 0.15 * (i % 3));
                const rr = 0.95 + 0.12 * Math.sin(li * TAU + i);
                m.position.set(Math.cos(a) * rr, 0.62 + 0.5 * (li - 0.5) + 0.08 * Math.sin(a * 2), Math.sin(a) * rr);
                m.scale.setScalar(s * (i % 2 ? 1.2 : 0.8));
                m.rotation.set(li * 6 + i, li * 4, 0);
            });
        },
        dispose() {
            // Meshes are disposed by MiniStage; the lights are ours.
            scene.remove(lights);
            spot.dispose();
            glint.dispose();
        },
    };
}
