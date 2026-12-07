'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { profile } from '@/data/profile';
import { projects } from '@/data/projects';
import { achievements } from '@/data/achievements';
import { playerCard as card } from '@/data/hero';

const MAX_TILT = 8; // degrees

// Honest numbers only: counted from the data files.
const stats = [
    { label: card.stats.projects, value: String(projects.length) },
    { label: card.stats.achievements, value: String(achievements.length) },
    { label: card.stats.base, value: card.baseValue },
];

// Gold foil frame (a purple glint in the lower corner) + pointer-following sheen. Built from theme vars so light mode works.
const frameStyle = {
    background: 'linear-gradient(140deg, var(--gold), color-mix(in srgb, var(--gold) 35%, var(--bg)) 45%, var(--gold) 70%, var(--purple-bright))',
    boxShadow: '0 30px 60px -30px color-mix(in srgb, var(--gold) 45%, transparent)',
};
const sheenStyle = {
    opacity: 'var(--sheen, 0)',
    background:
        'radial-gradient(circle at var(--mx, 50%) var(--my, 50%), color-mix(in srgb, var(--gold) 38%, transparent), transparent 55%), ' +
        'linear-gradient(115deg, transparent calc(var(--mx, 50%) - 25%), color-mix(in srgb, var(--gold) 22%, transparent) var(--mx, 50%), transparent calc(var(--mx, 50%) + 25%))',
    mixBlendMode: 'soft-light',
    transition: 'opacity 0.35s ease',
};

// Live local time in Davao. Rendered only after mount (no hydration mismatch);
// it updates once a minute, which is content, not decorative motion.
function useLocalTime(timeZone) {
    const [time, setTime] = useState(null);
    useEffect(() => {
        const fmt = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' });
        const update = () => setTime(fmt.format(new Date()));
        update();
        let interval;
        const timeout = setTimeout(() => {
            update();
            interval = setInterval(update, 60_000);
        }, 60_000 - (Date.now() % 60_000));
        return () => {
            clearTimeout(timeout);
            clearInterval(interval);
        };
    }, [timeZone]);
    return time;
}

export default function PlayerCard({ className = '' }) {
    const tiltRef = useRef(null);
    const imgRef = useRef(null);
    const [photoOk, setPhotoOk] = useState(true);
    const time = useLocalTime(card.timeZone);

    // The SSR'd <img> may fail before React attaches onError — catch that case too.
    useEffect(() => {
        const img = imgRef.current;
        if (img && img.complete && img.naturalWidth === 0) setPhotoOk(false);
    }, []);

    // Hover tilt + sheen: fine pointers only, never with reduced motion. No idle motion.
    useLayoutEffect(() => {
        const el = tiltRef.current;
        if (!el || prefersReducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3.out' });
        const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3.out' });
        const onMove = (e) => {
            const r = el.parentElement.getBoundingClientRect(); // untilted box: no feedback loop
            const px = (e.clientX - r.left) / r.width; // 0..1
            const py = (e.clientY - r.top) / r.height;
            ry((px - 0.5) * 2 * MAX_TILT);
            rx((0.5 - py) * 2 * MAX_TILT);
            el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
            el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
            el.style.setProperty('--sheen', '1');
        };
        const onLeave = () => {
            rx(0);
            ry(0);
            el.style.setProperty('--sheen', '0');
        };
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerleave', onLeave);
        return () => {
            el.removeEventListener('pointermove', onMove);
            el.removeEventListener('pointerleave', onLeave);
            gsap.set(el, { clearProps: 'transform' });
        };
    }, []);

    return (
        <article aria-label={`Player card: ${profile.name}`} className={`[perspective:1100px] ${className}`}>
            <div ref={tiltRef} className="relative rounded-[1.6rem] p-[2px]" style={frameStyle}>
                <div className="relative overflow-hidden rounded-[calc(1.6rem-2px)] bg-elev">
                    {/* Portrait */}
                    <div className="relative aspect-[4/4.6] overflow-hidden bg-surface">
                        {photoOk ? (
                            <>
                                <img
                                    ref={imgRef}
                                    src={card.photo}
                                    alt={card.photoAlt}
                                    className="h-full w-full object-cover object-top [[data-theme=light]_&]:hidden"
                                    onError={() => setPhotoOk(false)}
                                />
                                <img
                                    src={card.photoLight}
                                    alt={card.photoAlt}
                                    className="hidden h-full w-full object-cover object-top [[data-theme=light]_&]:block"
                                    onError={() => setPhotoOk(false)}
                                />
                            </>
                        ) : (
                            <div className="relative grid h-full w-full place-items-center" role="img" aria-label={card.photoAlt}>
                                {/* Centre-court circle behind the initials */}
                                <span aria-hidden="true" className="absolute aspect-square w-[70%] rounded-full border border-line" />
                                <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px bg-line" />
                                <span aria-hidden="true" className="relative font-display text-[clamp(5rem,9vw,7.5rem)] leading-none text-gold-text">
                                    {card.initials}
                                </span>
                            </div>
                        )}

                        {/* Dark scrim so light text on the photo stays readable */}
                        {photoOk && <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />}

                        {time && (
                            <p className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full border border-gold/50 bg-bg/80 px-2.5 py-1 font-mono text-[0.62rem] uppercase tracking-[0.16em] text-text backdrop-blur">
                                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-gold" />
                                <span className="sr-only">Local time in </span>
                                {card.timeLabel} · <time>{time}</time>
                            </p>
                        )}

                        <div className={`absolute inset-x-0 bottom-0 p-4 ${photoOk ? 'text-[#f5f3ee]' : 'text-text'}`}>
                            <p className="font-display text-[2.6rem] uppercase leading-[0.9] tracking-tight">{card.nickname}</p>
                            <p className={`mt-1 font-mono text-[0.62rem] uppercase tracking-[0.2em] ${photoOk ? 'opacity-80' : 'text-muted'}`}>{card.fullName}</p>
                        </div>
                    </div>

                    <div className="h-px bg-line" aria-hidden="true" />

                    {/* Role, position, stats */}
                    <div className="px-4 pb-3.5 pt-4">
                        <p className="text-sm font-semibold text-text">{profile.title}</p>
                        <p className="mt-0.5 font-mono text-[0.62rem] uppercase tracking-[0.2em] text-gold-text">
                            <span className="sr-only">Position: </span>
                            {card.position}
                        </p>
                    </div>

                    {/* Stat band: jersey-style purple panel with gold numbers. The purple fill is the
                        same in both themes, so raw gold (not gold-text) is the readable choice here. */}
                    <dl className="grid grid-cols-3 divide-x divide-gold/30 border-t-2 border-gold bg-purple py-3 text-center">
                        {stats.map((s) => (
                            <div key={s.label} className="flex flex-col-reverse gap-1 px-1">
                                <dt className="font-mono text-[0.55rem] uppercase tracking-[0.14em] text-on-purple/85">{s.label}</dt>
                                <dd className={`font-display uppercase leading-none text-gold ${s.value.length > 3 ? 'text-base' : 'text-2xl'}`}>{s.value}</dd>
                            </div>
                        ))}
                    </dl>

                    {/* Holographic sheen (hover only) */}
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={sheenStyle} />
                </div>
            </div>
        </article>
    );
}
