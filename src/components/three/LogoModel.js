// The LA monogram as a real 3D object: the two SVG paths from ui/Logo.jsx, extruded with a small
// bevel. three.js is imported dynamically, so this module is safe to import anywhere (no SSR work).
//
//   const api = await createLogoScene(canvas);   // throws if WebGL is unavailable
//   api.setSize(w, h); api.render(); api.dispose();
//
// World units = CSS pixels on the z = 0 plane (the camera distance is derived from the fov), so a
// DOM rect maps straight onto the scene. `api.size` is the model's front face in model units
// (= the SVG viewBox units of the glyphs) and `api.size.front` the z of that face.
import { LOGO_INK_D, LOGO_ACCENT_D } from '@/components/ui/Logo';

const FOV = 30;
const DEPTH = 7;
const ARROW_LIFT = 1.4; // the gold arrow stands a little proud of the letters
const EXTRUDE = { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.6, bevelSegments: 3, curveSegments: 1 };

// "M x y L x y … Z" (absolute M/L/Z only) → arrays of [x, y] points, one per closed subpath.
const parsePath = (d) =>
    d
        .split(/M/i)
        .map((part) => part.replace(/Z/gi, '').trim())
        .filter(Boolean)
        .map((part) => {
            const nums = part.split(/[\sL,]+/i).filter(Boolean).map(Number);
            const pts = [];
            for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
            return pts;
        });

export async function createLogoScene(canvas) {
    const THREE = await import('three');
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');

    // Each subpath becomes its own solid shape (no holes). SVG is y-down, so flip y.
    const toShapes = (d) =>
        parsePath(d).map((pts) => {
            let v = pts.map(([x, y]) => new THREE.Vector2(x, -y));
            if (THREE.ShapeUtils.isClockWise(v)) v = v.reverse();
            return new THREE.Shape(v);
        });

    const inkShapes = toShapes(LOGO_INK_D);
    const arrowShapes = toShapes(LOGO_ACCENT_D);

    // Nominal front-face bounds (the SVG glyph box), used to centre the group.
    const box = new THREE.Box2();
    [...inkShapes, ...arrowShapes].forEach((s) => s.getPoints().forEach((p) => box.expandByPoint(p)));
    const center = box.getCenter(new THREE.Vector2());
    const width = box.max.x - box.min.x;
    const height = box.max.y - box.min.y;

    const inkGeo = new THREE.ExtrudeGeometry(inkShapes, EXTRUDE);
    const arrowGeo = new THREE.ExtrudeGeometry(arrowShapes, EXTRUDE);
    // Extrusion spans z ∈ [-bevelThickness, depth + bevelThickness]; centre it on z = 0.
    inkGeo.translate(-center.x, -center.y, -DEPTH / 2);
    arrowGeo.translate(-center.x, -center.y, -DEPTH / 2 + ARROW_LIFT);

    const inkMat = new THREE.MeshPhysicalMaterial({ color: '#6b35b8', metalness: 0.6, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 });
    const arrowMat = new THREE.MeshPhysicalMaterial({ color: '#fdb927', metalness: 0.85, roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.2 });

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envTex = pmrem.fromScene(room, 0.04).texture;
    scene.environment = envTex;
    room.dispose?.();

    const key = new THREE.DirectionalLight('#ffffff', 1.6);
    key.position.set(-0.6, 1, 1.2);
    const rim = new THREE.DirectionalLight('#ffc75a', 2.4);
    rim.position.set(1.2, 0.4, -1);
    scene.add(key, rim);

    const model = new THREE.Group();
    model.add(new THREE.Mesh(inkGeo, inkMat), new THREE.Mesh(arrowGeo, arrowMat));
    scene.add(model);

    const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10000);

    return {
        model,
        camera,
        size: { w: width, h: height, front: DEPTH / 2 + EXTRUDE.bevelThickness },
        setSize(w, h) {
            if (!w || !h) return;
            renderer.setSize(w, h, false);
            // Distance at which the z = 0 plane shows exactly h world units (1 unit = 1 CSS px).
            const dist = h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
            camera.aspect = w / h;
            camera.position.set(0, 0, dist);
            camera.near = dist / 20;
            camera.far = dist * 4;
            camera.updateProjectionMatrix();
        },
        render() {
            renderer.render(scene, camera);
        },
        dispose() {
            inkGeo.dispose();
            arrowGeo.dispose();
            inkMat.dispose();
            arrowMat.dispose();
            envTex.dispose();
            pmrem.dispose();
            scene.environment = null;
            renderer.dispose();
        },
    };
}
