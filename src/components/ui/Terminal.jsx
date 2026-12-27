'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

/**
 * A live CLI session: types each command with human jitter, prints its output line by line,
 * then the next command; after the last one it waits, runs `clear` and loops.
 * Runs only while on screen and the tab is visible; timers are cleared on pause/unmount.
 * Reduced motion → the full transcript, statically, with a solid caret.
 * The animated screen is aria-hidden; screen readers get a static sr-only transcript.
 *
 * script: [{ cmd: 'whoami', out: ['line', { text: 'line', tone: 'gold' | 'purple' | 'muted' }] }]
 */
const PROMPT_USER = 'lemuel@portfolio';
const TONES = { gold: 'text-gold-text', purple: 'text-purple-text', muted: 'text-muted' };
// Hard on/off blink like a real terminal cursor (steps, not a fade); never under reduced motion.
const CARET_CSS =
    '@keyframes term-caret{0%,49%{opacity:1}50%,100%{opacity:0}}@media (prefers-reduced-motion:no-preference){.term-caret-blink{animation:term-caret 1.06s steps(1) infinite}}';
const BLINK = 'term-caret-blink';

const rand = ([min, max]) => min + Math.random() * (max - min);
const asLine = (o) => (typeof o === 'string' ? { text: o } : o);

// Flatten the script into timed steps. `d` is the [min, max] wait (ms) before the step runs.
function buildSteps(script) {
    const steps = [];
    const type = (cmd) => {
        steps.push({ t: 'prompt', d: [120, 220] });
        for (let i = 1; i <= cmd.length; i++) steps.push({ t: 'key', text: cmd.slice(0, i), d: i === 1 ? [450, 800] : [40, 90] });
        steps.push({ t: 'enter', d: [260, 420] });
    };
    script.forEach(({ cmd, out = [] }) => {
        type(cmd);
        out.forEach((o, i) => steps.push({ t: 'out', line: asLine(o), d: i === 0 ? [140, 260] : [30, 80] }));
    });
    // Rest on the final prompt ~4s, then `clear` and start over.
    steps.push({ t: 'prompt', d: [120, 220] });
    for (let i = 1; i <= 5; i++) steps.push({ t: 'key', text: 'clear'.slice(0, i), d: i === 1 ? [4000, 4000] : [40, 90] });
    steps.push({ t: 'enter', d: [260, 420] }, { t: 'clear', d: [60, 100] });
    return steps;
}

const EMPTY = { lines: [], input: '', phase: 'prompt', keying: false };

function apply(s, step) {
    switch (step.t) {
        case 'prompt':
            return { ...s, phase: 'prompt' };
        case 'key':
            return { ...s, phase: 'prompt', input: step.text, keying: true };
        case 'enter':
            return { lines: [...s.lines, { cmd: s.input }], input: '', phase: 'output', keying: false };
        case 'out':
            return { ...s, lines: [...s.lines, step.line] };
        case 'clear':
            return EMPTY;
        default:
            return s;
    }
}

function Prompt() {
    return (
        <>
            <span className="text-purple-text">{PROMPT_USER}</span>
            <span className="text-muted">:</span>
            <span className="text-gold-text">~</span>
            <span className="text-muted">$</span>{' '}
        </>
    );
}

function Line({ line }) {
    if (line.cmd !== undefined) {
        return (
            <p className="break-words text-text">
                <Prompt />
                {line.cmd}
            </p>
        );
    }
    return <p className={`break-words whitespace-pre-wrap ${TONES[line.tone] || 'text-text'}`}>{line.text}</p>;
}

export default function Terminal({ script = [], title = `${PROMPT_USER}: ~`, className = '' }) {
    const rootRef = useRef(null);
    const screenRef = useRef(null);
    const stepRef = useRef(0);
    // Gate on mount so the first client render matches the server HTML (no hydration mismatch).
    const prefersReduce = useReducedMotion();
    const [mounted, setMounted] = useState(false);
    const [inView, setInView] = useState(false);
    const [tabVisible, setTabVisible] = useState(true);
    const [screen, setScreen] = useState(EMPTY);
    const reduce = mounted && !!prefersReduce;
    const active = mounted && !reduce && inView && tabVisible;

    const steps = useMemo(() => buildSteps(script), [script]);
    // Full final transcript (reduced motion + screen readers).
    const transcript = useMemo(() => script.flatMap(({ cmd, out = [] }) => [{ cmd }, ...out.map(asLine)]), [script]);

    useEffect(() => {
        setMounted(true);
        const onVis = () => setTabVisible(!document.hidden);
        onVis();
        document.addEventListener('visibilitychange', onVis);
        return () => document.removeEventListener('visibilitychange', onVis);
    }, []);

    useEffect(() => {
        const el = rootRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') return;
        const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
        io.observe(el);
        return () => io.disconnect();
    }, []);

    // The session loop: one pending timer at a time; pausing just drops it and resumes at the same step.
    useEffect(() => {
        if (!active || !steps.length) return;
        let id;
        const next = () => {
            const step = steps[stepRef.current];
            id = setTimeout(() => {
                setScreen((s) => apply(s, step));
                stepRef.current = (stepRef.current + 1) % steps.length;
                next();
            }, rand(step.d));
        };
        next();
        return () => clearTimeout(id);
    }, [active, steps]);

    // Keep the newest line in view.
    useEffect(() => {
        const el = screenRef.current;
        if (el && !reduce) el.scrollTop = el.scrollHeight;
    }, [screen, reduce]);

    const lines = reduce ? transcript : screen.lines;
    const showPrompt = reduce || screen.phase === 'prompt';
    const caretBlinks = !reduce && !screen.keying;

    return (
        <div ref={rootRef} className={`overflow-hidden rounded-2xl border border-line bg-elev ${className}`}>
            <style>{CARET_CSS}</style>
            <div className="flex items-center gap-2 border-b border-line bg-surface/40 px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-gold" aria-hidden="true" />
                <span className="h-2.5 w-2.5 rounded-full bg-purple" aria-hidden="true" />
                <span className="h-2.5 w-2.5 rounded-full border border-muted/50" aria-hidden="true" />
                <span className="ml-2 truncate font-mono text-[0.75rem] uppercase tracking-[0.12em] text-muted lg:text-[0.68rem] lg:tracking-[0.18em]">{title}</span>
            </div>

            {/* Visual session. overflow-hidden (scrolled from code) so it is never a focusable scroller inside aria-hidden. */}
            <div
                ref={screenRef}
                aria-hidden="true"
                // Fixed height so typing never moves the page. Below lg it fits the longest command and its
                // output, older lines scroll away. contain: typing never re-lays out the rest of the page.
                className={`space-y-0.5 overflow-hidden p-4 font-mono text-[0.82rem] leading-relaxed contain-content md:p-5 md:text-[0.85rem] ${reduce ? '' : 'h-48 lg:h-80'}`}
            >
                {lines.map((line, i) => (
                    <Line key={i} line={line} />
                ))}
                <p className="break-words text-text">
                    {showPrompt && <Prompt />}
                    {showPrompt && !reduce && screen.input}
                    <span
                        className={`ml-px inline-block h-[1.05em] w-[0.55em] translate-y-[0.18em] bg-gold-text ${caretBlinks ? BLINK : ''}`}
                    />
                </p>
            </div>

            <div className="sr-only">
                <p>Terminal session:</p>
                {transcript.map((line, i) => (
                    <p key={i}>{line.cmd !== undefined ? `$ ${line.cmd}` : line.text}</p>
                ))}
            </div>
        </div>
    );
}
