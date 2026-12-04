'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';

// A first name set in a script face, drawn like a signature by HeroSection's intro timeline.
// The SVG sizes itself to the real glyph box once the font has loaded, so it can be scaled
// with CSS height (in em) like normal display type. Static by default: the final, fully
// drawn state is what renders without JS or under reduced motion.
const FONT_SIZE = 200;
const PAD = 16;

export default function Signature({ text, className = '' }) {
    const textRef = useRef(null);
    const gradId = `sig-ink-${useId().replace(/[^\w-]/g, '')}`;
    // Rough guess until the font is ready and the real box can be measured.
    const [box, setBox] = useState({ x: 0, y: -170, w: 560, h: 240 });

    useLayoutEffect(() => {
        let alive = true;
        const measure = () => {
            if (!alive || !textRef.current) return;
            const b = textRef.current.getBBox();
            if (b.width) setBox({ x: b.x, y: b.y, w: b.width, h: b.height });
        };
        measure();
        document.fonts?.ready.then(measure);
        return () => {
            alive = false;
        };
    }, []);

    const { x, y, w, h } = box;
    const viewBox = [x - PAD, y - PAD, w * 1.08 + PAD * 2, h + PAD * 2].map((n) => Math.round(n)).join(' ');
    // Pen flourish under the name, from the first letter past the last one.
    const flourish = `M ${x + w * 0.06} ${y + h * 0.9} C ${x + w * 0.38} ${y + h * 0.8}, ${x + w * 0.72} ${y + h * 1.0}, ${x + w * 1.06} ${y + h * 0.74}`;

    return (
        <svg data-sig viewBox={viewBox} className={className} aria-hidden="true" focusable="false" style={{ overflow: 'visible' }}>
            <text
                ref={textRef}
                data-sig-text
                x="0"
                y="0"
                fontSize={FONT_SIZE}
                className="font-signature"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
            >
                {text}
            </text>
            {/* Flourish ink runs gold → purple along the stroke (gold-text so it holds up on the light theme). */}
            <defs>
                <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1={x + w * 0.06} y1="0" x2={x + w * 1.06} y2="0">
                    <stop offset="0" style={{ stopColor: 'var(--gold-text)' }} />
                    <stop offset="0.45" style={{ stopColor: 'var(--gold-text)' }} />
                    <stop offset="1" style={{ stopColor: 'var(--purple-bright)' }} />
                </linearGradient>
            </defs>
            <path data-sig-flourish d={flourish} fill="none" stroke={`url(#${gradId})`} strokeWidth="5" strokeLinecap="round" />
        </svg>
    );
}
