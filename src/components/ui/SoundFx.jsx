'use client';

import { useEffect } from 'react';
import { sound } from '@/lib/sound';

// Site-wide UI sounds, mounted once in the root layout. Delegated listeners, so every link and
// button gets a quiet hover tick (mouse only) and a soft click — no per-component wiring.
const INTERACTIVE = 'a[href], button:not([disabled]), [role="button"], summary, select, label[for], input[type="checkbox"], input[type="radio"], input[type="submit"]';
const HOVER_GAP_MS = 70; // throttle so sweeping across a menu doesn't machine-gun ticks

export default function SoundFx() {
    useEffect(() => {
        let lastEl = null;
        let lastAt = 0;

        const onGesture = () => sound.unlock();

        const onOver = (e) => {
            if (e.pointerType !== 'mouse') return; // no hover sounds on touch
            const el = e.target.closest?.(INTERACTIVE);
            if (!el || el === lastEl) return; // only when entering a new element
            lastEl = el;
            const now = performance.now();
            if (now - lastAt < HOVER_GAP_MS) return;
            lastAt = now;
            sound.hover();
        };
        const onOut = (e) => {
            if (lastEl && !lastEl.contains(e.relatedTarget)) lastEl = null;
        };
        // `click` also fires for Enter/Space, so keyboard users get the same feedback.
        const onClick = (e) => {
            if (e.target.closest?.('[data-no-sound]')) return;
            if (e.target.closest?.(INTERACTIVE)) sound.click();
        };

        window.addEventListener('pointerdown', onGesture, { passive: true });
        window.addEventListener('keydown', onGesture);
        document.addEventListener('pointerover', onOver, { passive: true });
        document.addEventListener('pointerout', onOut, { passive: true });
        document.addEventListener('click', onClick, true);
        return () => {
            window.removeEventListener('pointerdown', onGesture);
            window.removeEventListener('keydown', onGesture);
            document.removeEventListener('pointerover', onOver);
            document.removeEventListener('pointerout', onOut);
            document.removeEventListener('click', onClick, true);
        };
    }, []);

    return null;
}
