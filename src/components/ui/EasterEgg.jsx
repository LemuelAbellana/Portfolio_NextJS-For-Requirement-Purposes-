'use client';

import { useEffect } from 'react';
import { profile } from '@/data/profile';

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let greeted = false; // module-level so React strict mode doesn't log twice

// Brief full-screen "MAMBA MENTALITY" in outlined gold, then it fades away.
function mambaMentality() {
    if (document.getElementById('mamba-egg')) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const layer = document.createElement('div');
    layer.id = 'mamba-egg';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText =
        'position:fixed;inset:0;z-index:9998;display:grid;place-content:center;pointer-events:none;text-align:center;background:color-mix(in srgb,var(--bg) 88%,transparent);';
    layer.innerHTML =
        '<div class="text-outline" style="font-family:var(--font-display);font-size:clamp(4rem,17vw,16rem);line-height:.85;text-transform:uppercase;letter-spacing:-.01em">Mamba<br/>Mentality</div>';
    document.body.appendChild(layer);
    const fade = (from, to, opts) => (reduce ? null : layer.animate([{ opacity: from }, { opacity: to }], { fill: 'forwards', easing: 'ease', ...opts }));
    fade(0, 1, { duration: 400 });
    fade(1, 0, { duration: 600, delay: 2500 });
    setTimeout(() => layer.remove(), reduce ? 2500 : 3150);
}

export default function EasterEgg() {
    useEffect(() => {
        if (!greeted) {
            greeted = true;
            console.log(
                `%cLGA%c\nHey, fellow developer. Curious how this was built?\nEmail: ${profile.email}\nGitHub: ${profile.github}\nP.S. try the Konami code.`,
                'font:400 28px Anton,Impact,sans-serif;color:#0a0a0a;background:#fdb927;padding:4px 14px;border-left:6px solid #6b3fa0',
                'font:13px "JetBrains Mono",monospace;color:inherit'
            );
        }
        let idx = 0;
        const onKey = (e) => {
            const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
            idx = key === KONAMI[idx] ? idx + 1 : key === KONAMI[0] ? 1 : 0;
            if (idx === KONAMI.length) {
                idx = 0;
                mambaMentality();
                console.log('%c↑↑↓↓←→←→BA — Mamba mentality unlocked.', 'color:#fdb927');
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    return null;
}
