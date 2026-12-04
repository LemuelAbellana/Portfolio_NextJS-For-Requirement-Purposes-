'use client';

// A small, self-contained three.js stage for 3D "icons" inside sections.
//
//   <MiniStage build={buildTrophy} label="3D trophy" className="h-64 w-60" fallback={<Trophy />} />
//
// `build(THREE, scene, camera)` is called once and returns { object, update(t, dt, state), dispose? }.
//   t, dt   seconds (dt clamped to ≤ 0.05; 0 on the single reduced-motion frame)
//   state = { progress, pointer: { x, y }, hover, inView }
//   progress  0 when the stage's top is at the viewport bottom → 1 when its bottom is at the viewport top
//             (or, with a `progressRef` prop, whatever number 0..1 is in progressRef.current — e.g. a
//             ScrollTrigger scrub on a pinned/sticky bridge, where the stage's own rect doesn't move)
//   pointer   -1..1 relative to the stage centre (x right, y UP), eased; 0,0 until the pointer moves
//   hover     pointer is inside the stage's rect (computed from the rect, so it also works with
//             pointer-events: none on the wrapper)
//
// three is imported lazily once the stage is within ~400px of the viewport. The loop runs only
// while the stage is on screen and the tab is visible. Reduced motion → one static frame at
// progress 0.5 (the resting pose). No WebGL / failed import → the fallback stays.
import { useEffect, useRef, useState } from 'react';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export default function MiniStage({ build, className = '', label, fallback = null, progressRef = null }) {
    const wrapRef = useRef(null);
    const progressSrc = useRef(progressRef);
    progressSrc.current = progressRef;
    const innerRef = useRef(null);
    const buildRef = useRef(build);
    buildRef.current = build;
    const [live, setLive] = useState(false);

    useEffect(() => {
        const wrap = wrapRef.current;
        const inner = innerRef.current;
        if (!wrap || !inner) return;

        let disposed = false;
        let teardown = null;

        const init = async () => {
            let THREE, RoomEnvironment;
            try {
                THREE = await import('three');
                ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
            } catch {
                return; // keep the fallback
            }
            if (disposed) return;

            // A fresh canvas per mount, so a lost context is never reused.
            const canvas = document.createElement('canvas');
            canvas.setAttribute('aria-hidden', 'true');
            canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;opacity:0;transition:opacity .6s ease';

            let renderer;
            try {
                renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
            } catch {
                return; // no WebGL
            }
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

            const key = new THREE.DirectionalLight('#ffe7bf', 1.5);
            key.position.set(-2.5, 3.5, 4);
            scene.add(key);

            const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
            camera.position.set(0, 0, 8);
            camera.lookAt(0, 0, 0);

            let ctrl = null;
            try {
                ctrl = buildRef.current?.(THREE, scene, camera) || null;
            } catch (err) {
                console.error('[MiniStage] build failed', err);
            }
            if (!ctrl || typeof ctrl.update !== 'function') {
                envTex.dispose();
                pmrem.dispose();
                renderer.dispose();
                renderer.forceContextLoss?.();
                return;
            }
            if (ctrl.object && !ctrl.object.parent) scene.add(ctrl.object);
            inner.appendChild(canvas);

            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const state = { progress: 0, pointer: { x: 0, y: 0 }, hover: false, inView: false };
            let client = null; // last pointer position in viewport px
            let raf = 0;
            let last = 0;
            let time = 0; // seconds of running time (does not advance while paused)
            let shown = false;

            const measure = () => {
                const r = wrap.getBoundingClientRect();
                const vh = window.innerHeight || 1;
                const ext = progressSrc.current?.current;
                state.progress = typeof ext === 'number' ? clamp(ext, 0, 1) : clamp((vh - r.top) / (vh + r.height || 1), 0, 1);
                return r;
            };

            const render = () => {
                renderer.render(scene, camera);
                if (!shown) {
                    shown = true;
                    canvas.style.opacity = '1';
                    setLive(true);
                }
            };

            const resize = () => {
                const w = wrap.clientWidth;
                const h = wrap.clientHeight;
                if (!w || !h) return false;
                renderer.setSize(w, h, false);
                camera.aspect = w / h;
                camera.updateProjectionMatrix();
                return true;
            };

            const staticFrame = () => {
                if (!resize()) return;
                ctrl.update(0, 0, { progress: 0.5, pointer: { x: 0, y: 0 }, hover: false, inView: true });
                render();
            };

            const frame = (now) => {
                raf = requestAnimationFrame(frame);
                const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
                last = now;
                time += dt;
                const r = measure();
                let tx = 0;
                let ty = 0;
                state.hover = false;
                if (client && r.width && r.height) {
                    tx = clamp(((client.x - r.left) / r.width) * 2 - 1, -1, 1);
                    ty = clamp(1 - ((client.y - r.top) / r.height) * 2, -1, 1);
                    state.hover = client.x >= r.left && client.x <= r.right && client.y >= r.top && client.y <= r.bottom;
                }
                const k = 1 - Math.exp(-dt * 5);
                state.pointer.x += (tx - state.pointer.x) * k;
                state.pointer.y += (ty - state.pointer.y) * k;
                try {
                    ctrl.update(time, dt, state);
                } catch (err) {
                    pause();
                    console.error('[MiniStage] update failed', err);
                    return;
                }
                render();
            };

            const play = () => {
                if (raf || reduced || !state.inView || document.hidden) return;
                last = performance.now();
                raf = requestAnimationFrame(frame);
            };
            const pause = () => {
                cancelAnimationFrame(raf);
                raf = 0;
            };

            const onPointer = (e) => {
                client = { x: e.clientX, y: e.clientY };
            };
            const onLeave = () => {
                client = null;
            };
            // Touch has no hover: forget the finger once it lifts.
            const onUp = (e) => {
                if (e.pointerType !== 'mouse') client = null;
            };
            const onVisibility = () => (document.hidden ? pause() : play());

            const io = new IntersectionObserver(
                (entries) => {
                    state.inView = entries[entries.length - 1].isIntersecting;
                    if (state.inView) play();
                    else pause();
                },
                { rootMargin: '40px 0px' }
            );
            const ro = new ResizeObserver(() => {
                if (reduced) staticFrame();
                else resize();
            });

            if (reduced) staticFrame();
            else {
                resize();
                window.addEventListener('pointermove', onPointer, { passive: true });
                window.addEventListener('pointerdown', onPointer, { passive: true });
                window.addEventListener('pointerup', onUp, { passive: true });
                window.addEventListener('pointercancel', onUp, { passive: true });
                document.documentElement.addEventListener('pointerleave', onLeave);
                document.addEventListener('visibilitychange', onVisibility);
                io.observe(wrap);
            }
            ro.observe(wrap);

            teardown = () => {
                pause();
                io.disconnect();
                ro.disconnect();
                window.removeEventListener('pointermove', onPointer);
                window.removeEventListener('pointerdown', onPointer);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onUp);
                document.documentElement.removeEventListener('pointerleave', onLeave);
                document.removeEventListener('visibilitychange', onVisibility);
                try {
                    ctrl.dispose?.();
                } catch {
                    /* model cleanup is best effort */
                }
                const mats = new Set();
                scene.traverse((o) => {
                    o.geometry?.dispose?.();
                    const m = o.material;
                    if (m) (Array.isArray(m) ? m : [m]).forEach((x) => mats.add(x));
                });
                mats.forEach((m) => {
                    Object.values(m).forEach((v) => v && v.isTexture && v.dispose());
                    m.dispose();
                });
                scene.environment = null;
                envTex.dispose();
                pmrem.dispose();
                renderer.dispose();
                renderer.forceContextLoss?.();
                canvas.remove();
            };
        };

        // Lazy: only load three once the stage is near the viewport.
        const near = new IntersectionObserver(
            (entries) => {
                if (!entries.some((e) => e.isIntersecting)) return;
                near.disconnect();
                init();
            },
            { rootMargin: '400px 0px' }
        );
        near.observe(wrap);

        return () => {
            disposed = true;
            near.disconnect();
            teardown?.();
        };
    }, []);

    return (
        <div ref={wrapRef} className={className} role="img" aria-label={label}>
            <div ref={innerRef} className="relative h-full w-full">
                {!live && fallback && (
                    <div aria-hidden="true" className="absolute inset-0 grid place-items-center">
                        {fallback}
                    </div>
                )}
            </div>
        </div>
    );
}
