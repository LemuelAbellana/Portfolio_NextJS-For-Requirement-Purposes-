'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'motion/react';

/**
 * Black/gold fake terminal: types a command, then prints output lines once,
 * when scrolled into view. Reduced motion → final state immediately.
 * The caret is static (no blinking). All text is real DOM text.
 * Colours are tokens only (caret uses gold-text so it stays visible on the light theme).
 */
export default function Terminal({ command = 'whoami', lines = [], title = 'lemuel@portfolio', className = '' }) {
    const rootRef = useRef(null);
    const inView = useInView(rootRef, { once: true, amount: 0.4 });
    // Gate on mount so the first client render matches the server HTML (no hydration mismatch).
    const prefersReduce = useReducedMotion();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    const reduce = mounted && !!prefersReduce;
    const [typed, setTyped] = useState('');
    const [shown, setShown] = useState(0);
    const done = reduce || shown >= lines.length;

    useEffect(() => {
        if (reduce || !inView) return;
        const timers = [];
        let t = 250;
        for (let i = 1; i <= command.length; i++) {
            timers.push(setTimeout(() => setTyped(command.slice(0, i)), t));
            t += 85;
        }
        t += 250;
        for (let j = 1; j <= lines.length; j++) {
            timers.push(setTimeout(() => setShown(j), t));
            t += 180;
        }
        return () => timers.forEach(clearTimeout);
    }, [inView, reduce, command, lines.length]);

    const prompt = (
        <span aria-hidden="true">
            <span className="text-gold-text">➜</span> <span className="text-muted">~</span>{' '}
        </span>
    );
    const caret = <span className="ml-0.5 inline-block h-[1em] w-[0.5em] translate-y-[0.15em] bg-gold-text" aria-hidden="true" />;

    return (
        <div ref={rootRef} className={`overflow-hidden rounded-2xl border border-line bg-elev ${className}`}>
            <div className="flex items-center gap-2 border-b border-line bg-surface/40 px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-gold" aria-hidden="true" />
                <span className="h-2.5 w-2.5 rounded-full bg-purple" aria-hidden="true" />
                <span className="h-2.5 w-2.5 rounded-full border border-muted/50" aria-hidden="true" />
                <span className="ml-2 truncate font-mono text-[0.68rem] uppercase tracking-[0.18em] text-muted">{title}</span>
            </div>
            <div className="p-5 font-mono text-[0.8rem] leading-relaxed md:text-sm">
                <p className="break-words text-text">
                    {prompt}
                    {reduce ? command : typed}
                    {!done && caret}
                </p>
                <dl className="mt-3 space-y-1">
                    {lines.map((line, i) => (
                        <div key={line.key} className={`flex gap-3 ${reduce || i < shown ? '' : 'invisible'}`}>
                            <dt className="w-16 shrink-0 text-gold-text">{line.key}</dt>
                            <dd className="min-w-0 flex-1 break-words text-text">{line.value}</dd>
                        </div>
                    ))}
                </dl>
                {done && (
                    <p className="mt-3 text-text" aria-hidden="true">
                        {prompt}
                        {caret}
                    </p>
                )}
            </div>
        </div>
    );
}
