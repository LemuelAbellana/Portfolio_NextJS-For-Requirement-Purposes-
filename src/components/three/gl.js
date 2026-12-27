// Shared by LogoModel and MiniStage: when the heavy 3D setup may run, and the renderer + room lighting.
// three is imported lazily, so this module is safe to import anywhere.

// Setup jobs run one at a time, in small steps. A job waits for a quiet moment (hero entrance over, not
// scrolling, browser idle) unless it has been hurried because its stage is about to be seen.
const jobs = [];
let busy = false;
let quietFrom = 0;
let introOver = false;

if (typeof window !== 'undefined') {
    window.addEventListener('scroll', () => (quietFrom = Math.max(quietFrom, performance.now() + 300)), { passive: true });
}

// The gap between two steps of a job: one frame when hurried, otherwise until the page is quiet.
const gap = (isNow) =>
    new Promise((resolve) => {
        const check = () => {
            if (isNow()) return requestAnimationFrame(() => setTimeout(resolve));
            if (window.__introDone && !introOver) {
                introOver = true;
                quietFrom = performance.now() + 2000; // the hero entrance plays first
            }
            if (!introOver || performance.now() < quietFrom) return setTimeout(check, 100);
            if (window.requestIdleCallback) requestIdleCallback(resolve, { timeout: 500 });
            else setTimeout(resolve, 50); // Safari
        };
        check();
    });

const pump = async () => {
    if (busy) return;
    busy = true;
    while (jobs.length) {
        await gap(() => jobs.some((j) => j.now));
        const job = jobs.find((j) => j.now) || jobs[0];
        if (!job) break;
        jobs.splice(jobs.indexOf(job), 1);
        try {
            await job.run(() => gap(() => job.now || jobs.some((j) => j.now)));
        } catch (err) {
            console.error('[3D] setup failed', err);
        }
    }
    busy = false;
};

/** Queues run(step); `await step()` inside it lets the page breathe. Returns { hurry, cancel }. */
export function schedule(run, now = false) {
    const job = { run, now };
    jobs.push(job);
    pump();
    return {
        hurry: () => (job.now = true),
        cancel: () => jobs.includes(job) && jobs.splice(jobs.indexOf(job), 1),
    };
}

/** Compiles a scene's shaders without blocking, one material per step: a whole batch stalls the GPU for several frames. */
export async function compileScene(renderer, scene, camera, step) {
    const byMaterial = new Map();
    scene.traverse((o) => o.material && byMaterial.set(o.material, o));
    for (const mesh of byMaterial.values()) {
        await step();
        await renderer.compileAsync(mesh, camera, scene);
    }
    await step();
}

/** Renderer with the site's look and its environment map. Throws if WebGL is unavailable. */
export async function createRenderer(canvas, powerPreference, step) {
    const [THREE, { RoomEnvironment }] = await Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js')]);
    await step();
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference });
    renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production'; // the check blocks on the driver
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    await step();

    const gl = { THREE, renderer, env: null };
    let target = null;
    const makeEnv = (room) => {
        target?.dispose();
        const pmrem = new THREE.PMREMGenerator(renderer);
        target = pmrem.fromScene(room, 0.04);
        gl.env = target.texture;
        room.dispose();
        pmrem.dispose();
    };
    // Compile the room's shaders first, for the state PMREM renders in (a float target, no tone mapping).
    const room = new RoomEnvironment();
    const probe = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    renderer.setRenderTarget(probe);
    await compileScene(renderer, room, new THREE.PerspectiveCamera(), step);
    renderer.setRenderTarget(null);
    probe.dispose();
    makeEnv(room);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    // Render targets don't survive a lost context (phones drop them in the background).
    canvas.addEventListener('webglcontextrestored', () => makeEnv(new RoomEnvironment()));
    await step();
    return gl;
}
