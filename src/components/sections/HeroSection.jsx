'use client';

import { useState, useEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap';

export default function HeroSection({ profile }) {
    const displayName = profile.name;
    const profileTagline = profile.tagline ?? 'Building elegant digital solutions from Davao City';
    const firstName = (displayName ?? 'Lemuel').split(' ')[0];
    const firstNameUpper = firstName.toUpperCase();
    const firstNameLetters = firstNameUpper.split('');
    const lastName = (displayName ?? 'Abellana').trim().split(/\s+/).slice(-1)[0];

    const containerRef = useRef(null);
    const heroItemsRef = useRef([]);
    const [activeLetterIndex, setActiveLetterIndex] = useState(-1);
    const [surnameVariantIndex, setSurnameVariantIndex] = useState(0);
    const surnameRef = useRef(null);
    const namePlaneRef = useRef(null);
    const nameFontIntervalRef = useRef(null);
    const wavePathMainRef = useRef(null);
    const waveTimelineRef = useRef(null);
    const [isMegaphoneActive, setIsMegaphoneActive] = useState(false);
    const [currentVerseIndex, setCurrentVerseIndex] = useState(-1);
    const isMobileViewRef = useRef(false);

    const bibleVerses = [
        '"Commit to the Lord whatever you do, and he will establish your plans." - Proverbs 16:3',
        '"When the time is right, I, the LORD, will make it happen." - Isaiah 60:22',
        '"I can do all things through Christ who strengthens me" - Philippians 4:13',
    ];

    const letterIcons = ['<>', '{}', '::', '[]', '/*', '*/'];

    const surnameVariants = [
        { text: lastName, font: '"Segoe Script", "Lucida Handwriting", cursive' },
        { text: '阿贝拉纳', font: '"Microsoft YaHei", "Noto Sans SC", sans-serif' },
        { text: 'アベラナ', font: '"Yu Gothic", "Noto Sans JP", sans-serif' },
        { text: 'أبيلانا', font: '"Noto Naskh Arabic", "Segoe UI", serif' },
        { text: '아벨라나', font: '"Malgun Gothic", "Noto Sans KR", sans-serif' },
    ];

    const waveTech =
        'Programming Languages — JavaScript — PHP — HTML — CSS — TypeScript — Python — Frameworks — Laravel — Svelte — React — Inertia — PHP — MySQL — Flutter — Livewire — Laravel — REST API — GitHub — Docker — NPM — ';
    const waveTrack = `${waveTech}${waveTech}${waveTech}`;

    const onNameMove = (event) => {
        const namePlane = namePlaneRef.current;
        if (!namePlane || isMobileViewRef.current) return;

        const rect = namePlane.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const rotateY = ((x / rect.width) - 0.5) * 22;
        const rotateX = ((y / rect.height) - 0.5) * -18;

        gsap.to(namePlane, {
            rotateX,
            rotateY,
            transformPerspective: 1200,
            transformOrigin: 'center',
            duration: 0.18,
            ease: 'power2.out',
        });
    };

    const onNameLeave = () => {
        const namePlane = namePlaneRef.current;
        if (!namePlane) return;

        gsap.to(namePlane, {
            rotateX: 0,
            rotateY: 0,
            duration: 0.45,
            ease: 'power3.out',
        });
    };

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const isMobileView = window.matchMedia('(max-width: 767px)').matches;
        isMobileViewRef.current = isMobileView;

        gsap.fromTo(
            heroItemsRef.current,
            { y: 60, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.9, stagger: 0.15, ease: 'power3.out' }
        );

        const surname = surnameRef.current;
        if (surname) {
            const surnameCycleMs = isMobileView ? 4200 : 2300;
            const fadeOutDuration = isMobileView ? 0.14 : 0.2;
            const fadeInDuration = isMobileView ? 0.2 : 0.32;

            nameFontIntervalRef.current = setInterval(() => {
                gsap.to(surname, {
                    opacity: 0.25,
                    y: isMobileView ? 4 : 10,
                    duration: fadeOutDuration,
                    ease: 'power2.in',
                    onComplete: () => {
                        setSurnameVariantIndex((prev) => (prev + 1) % surnameVariants.length);
                        gsap.fromTo(
                            surname,
                            { opacity: 0.25, y: isMobileView ? -4 : -10 },
                            { opacity: 1, y: 0, duration: fadeInDuration, ease: 'power2.out' }
                        );
                    },
                });
            }, surnameCycleMs);
        }

        const wavePathMain = wavePathMainRef.current;
        if (wavePathMain) {
            const prefersReducedMotion =
                typeof window !== 'undefined' &&
                window.matchMedia('(prefers-reduced-motion: reduce)').matches;

            // The <text> is the parent of the <textPath>; the referenced path holds the geometry.
            const textEl = wavePathMain.parentNode; // <text> (SVGTextContentElement)
            const pathEl = document.getElementById('sea-wave-1');

            // Distance (in % of path length) equal to ONE of the three repeated copies.
            let oneCopyPct = 33; // sensible fallback
            try {
                const textLen = textEl.getComputedTextLength();
                const pathLen = pathEl.getTotalLength();
                if (textLen > 0 && pathLen > 0) {
                    oneCopyPct = (textLen / 3) / pathLen * 100;
                }
            } catch (e) {
                // keep fallback
            }

            const startPct = -68;
            gsap.set(wavePathMain, { attr: { startOffset: startPct + '%' } });

            if (!prefersReducedMotion) {
                // Continuous, seamless scroll: shifting by exactly one copy realigns the
                // periodic text, so ease:'none' + repeat:-1 loops with no visible jump.
                waveTimelineRef.current = gsap.to(wavePathMain, {
                    attr: { startOffset: (startPct - oneCopyPct) + '%' },
                    duration: 14,
                    ease: 'none',
                    repeat: -1,
                });
            }
        }

        return () => {
            if (nameFontIntervalRef.current) clearInterval(nameFontIntervalRef.current);
            if (waveTimelineRef.current) waveTimelineRef.current.kill();
            if (container) {
                gsap.killTweensOf(container.querySelectorAll('*'));
            }
        };
    }, []);

    return (
        <>
            <section id="home" className="relative flex min-h-screen items-center overflow-hidden pt-20 pb-12 md:pt-24 md:pb-16" ref={containerRef}>
                <div className="hero-grid pointer-events-none absolute inset-0"></div>
                <div className="pointer-events-none absolute right-[12%] top-[20%] h-72 w-72 rounded-full bg-[var(--color-primary)]/20 blur-3xl"></div>

                <div className="relative mx-auto flex w-full max-w-6xl items-center justify-center px-6">
                    <div className="w-full text-center">
                        <div
                            className="relative mb-3"
                            ref={(n) => { heroItemsRef.current[0] = n; }}
                            onMouseMove={onNameMove}
                            onMouseLeave={onNameLeave}
                            role="presentation"
                        >
                            <div className="wave-layer pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[68vh] w-screen md:w-[140vw] -translate-x-1/2 -translate-y-1/2 overflow-hidden" aria-hidden="true">
                                <svg className="wave-svg" viewBox="0 0 1200 520" preserveAspectRatio="none">
                                    <defs>
                                        <path id="sea-wave-1" d="M-120 270 C 80 90, 240 450, 470 270 C 710 70, 900 470, 1130 270 C 1290 150, 1400 380, 1560 270" />
                                    </defs>

                                    <text className="sea-wave-text sea-wave-text-primary sea-wave-main">
                                        <textPath href="#sea-wave-1" startOffset="-88%" ref={wavePathMainRef}>{waveTrack}</textPath>
                                    </text>
                                </svg>
                            </div>

                            <div
                                className="megaphone-wrap"
                                ref={(n) => { heroItemsRef.current[2] = n; }}
                                role="group"
                                aria-label="Bible verse message"
                                onMouseEnter={() => {
                                    setIsMegaphoneActive(true);
                                    setCurrentVerseIndex((prev) => (prev + 1) % bibleVerses.length);
                                }}
                                onMouseLeave={() => setIsMegaphoneActive(false)}
                            >
                                <button
                                    className="megaphone-trigger"
                                    type="button"
                                    aria-label="Show shout"
                                >
                                    <span className="megaphone-emoji" aria-hidden="true">📣</span>
                                </button>
                                <span className={`megaphone-message ${isMegaphoneActive ? 'is-visible' : ''}`}>{bibleVerses[currentVerseIndex] ?? bibleVerses[0]}</span>
                            </div>

                            <h1 className="name-tilt font-display leading-[0.92] text-[clamp(3.7rem,11vw,9rem)]" ref={namePlaneRef}>
                                <span className="name-primary block" aria-label={firstNameUpper}>
                                    {firstNameLetters.map((letter, idx) => (
                                        <span
                                            key={idx}
                                            className={`name-letter ${activeLetterIndex === idx ? 'is-active' : ''}`}
                                            onMouseEnter={() => setActiveLetterIndex(idx)}
                                            onMouseLeave={() => setActiveLetterIndex(-1)}
                                            role="button"
                                            tabIndex={0}
                                            data-icon={letterIcons[idx % letterIcons.length]}
                                        >
                                            {letter}
                                        </span>
                                    ))}
                                </span>
                                <span className="block text-[clamp(3.8rem,11.2vw,9.2rem)] text-white/75" ref={surnameRef} style={{ fontFamily: surnameVariants[surnameVariantIndex].font }}>
                                    {surnameVariants[surnameVariantIndex].text}
                                </span>
                            </h1>
                        </div>

                        <p className="mx-auto mt-6 max-w-2xl text-lg text-[var(--color-muted)]" ref={(n) => { heroItemsRef.current[1] = n; }}>{profileTagline}</p>
                    </div>
                </div>
            </section>

            <style jsx>{`
                .name-tilt {
                    transform-style: preserve-3d;
                    will-change: transform;
                }

                .name-primary {
                    font-family: var(--font-sans);
                    font-weight: 800;
                    letter-spacing: 0.06em;
                }

                .name-letter {
                    position: relative;
                    display: inline-block;
                    transition: color 0.2s ease, transform 0.2s ease, text-shadow 0.2s ease;
                    padding: 0 0.02em;
                }

                .name-letter::after {
                    content: attr(data-icon);
                    position: absolute;
                    left: 50%;
                    top: -0.82em;
                    transform: translateX(-50%) scale(0.7);
                    opacity: 0;
                    font-family: var(--font-mono);
                    font-size: 0.2em;
                    color: var(--color-warm);
                    transition: opacity 0.2s ease, transform 0.2s ease;
                    pointer-events: none;
                }

                .name-letter.is-active {
                    color: var(--color-warm);
                    transform: translateY(-0.03em) scale(1.06);
                    text-shadow: 0 0 12px color-mix(in srgb, var(--color-warm) 48%, transparent);
                }

                .name-letter.is-active::after {
                    opacity: 1;
                    transform: translateX(-50%) translateY(-0.08em) scale(1);
                }

                .wave-layer {
                    opacity: 0.28;
                }

                .wave-svg {
                    width: 100%;
                    height: 100%;
                    min-height: 460px;
                }

                .sea-wave-text {
                    font-family: var(--font-mono);
                    font-size: 23px;
                    letter-spacing: 0.02em;
                    fill: color-mix(in srgb, var(--color-muted) 54%, transparent);
                }

                .sea-wave-text-primary {
                    fill: color-mix(in srgb, var(--color-muted) 52%, transparent);
                }

                .sea-wave-main {
                    opacity: 0.95;
                    will-change: transform;
                }

                @media (prefers-reduced-motion: reduce) {
                    .sea-wave-main {
                        will-change: auto;
                    }
                }

                .megaphone-wrap {
                    position: absolute;
                    top: -5rem;
                    left: 50%;
                    transform: translateX(calc(-50% - clamp(1.1rem, 2.2vw, 2rem)));
                    margin: 0;
                    display: inline-flex;
                    align-items: center;
                    justify-content: flex-start;
                    gap: 0.55rem;
                    z-index: 5;
                }

                .megaphone-trigger {
                    display: inline-flex;
                    height: auto;
                    width: auto;
                    align-items: center;
                    justify-content: center;
                    padding: 0;
                    border: none;
                    background: transparent;
                    box-shadow: none;
                    transition: transform 0.2s ease;
                    cursor: pointer;
                }

                .megaphone-trigger:hover {
                    transform: scale(1.08);
                }

                .megaphone-trigger:hover .megaphone-emoji {
                    animation: megaphone-shake 0.55s ease-in-out infinite;
                }

                .megaphone-emoji {
                    font-size: 1.85rem;
                    line-height: 1;
                    transform-origin: 70% 30%;
                }

                .megaphone-message {
                    position: relative;
                    display: block;
                    width: min(60vw, 26rem);
                    opacity: 0;
                    transform: translateX(-0.2rem);
                    overflow: visible;
                    white-space: normal;
                    color: var(--color-warm);
                    font-family: var(--font-mono);
                    font-size: 0.82rem;
                    line-height: 1.45;
                    text-align: left;
                    font-weight: 700;
                    letter-spacing: 0.02em;
                    visibility: hidden;
                    transition: opacity 0.25s ease, transform 0.25s ease;
                    pointer-events: none;
                    z-index: 4;
                }

                .megaphone-message.is-visible {
                    opacity: 1;
                    visibility: visible;
                    transform: translateX(0);
                    animation: shout-pop 0.45s ease;
                }

                @keyframes megaphone-shake {
                    0% {
                        transform: rotate(0deg);
                    }

                    25% {
                        transform: rotate(-8deg);
                    }

                    50% {
                        transform: rotate(7deg);
                    }

                    75% {
                        transform: rotate(-6deg);
                    }

                    100% {
                        transform: rotate(0deg);
                    }
                }

                @keyframes shout-pop {
                    0% {
                        letter-spacing: 0.02em;
                        transform: translateX(-0.2rem) scale(0.92);
                    }

                    70% {
                        letter-spacing: 0.04em;
                        transform: translateX(0.03rem) scale(1.05);
                    }

                    100% {
                        letter-spacing: 0.02em;
                        transform: translateX(0) scale(1);
                    }
                }

                @media (max-width: 767px) {
                    #home {
                        overflow: visible;
                    }

                    .wave-layer {
                        height: 86vh;
                        width: 160vw;
                        overflow: visible;
                    }

                    .wave-svg {
                        min-height: 510px;
                    }

                    .sea-wave-text {
                        font-size: 16px;
                    }

                    .megaphone-wrap {
                        position: relative;
                        top: auto;
                        left: auto;
                        transform: none;
                        margin: 0 auto 1rem;
                        display: flex;
                        flex-direction: row;
                        flex-wrap: nowrap;
                        justify-content: center;
                        align-items: center;
                        gap: 0.5rem;
                        width: min(90vw, 30rem);
                        max-width: 100%;
                    }

                    .megaphone-trigger {
                        flex: 0 0 auto;
                    }

                    .megaphone-emoji {
                        font-size: 1.55rem;
                    }

                    .megaphone-message {
                        flex: 1 1 auto;
                        width: auto;
                        max-width: 100%;
                        min-width: 0;
                        font-size: clamp(0.76rem, 2.65vw, 0.9rem);
                        line-height: 1.4;
                        text-align: left;
                        white-space: normal;
                        overflow-wrap: anywhere;
                        word-break: break-word;
                        opacity: 1;
                        visibility: visible;
                        transform: translateX(0);
                        animation: none;
                    }

                    .name-tilt {
                        padding-top: 2.4rem;
                    }
                }

                @media (max-width: 420px) {
                    .megaphone-wrap {
                        gap: 0.3rem;
                        width: min(92vw, 21rem);
                    }

                    .megaphone-message {
                        font-size: 0.78rem;
                        line-height: 1.3;
                    }
                }
            `}</style>
        </>
    );
}
