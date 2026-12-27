'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, ChevronDown, CircleAlert, CircleCheck, Clock, Copy, Download, Mail, RotateCcw, Send } from 'lucide-react';
import { gsap, prefersReducedMotion, SplitText } from '@/lib/gsap';
import MiniStage from '@/components/three/MiniStage';
import buildPlane from '@/components/three/models/plane';
import { formspreeId, resumeHref } from '@/data/site';
import { profile as profileData } from '@/data/profile';
import { otherInquiries, services } from '@/data/services';

const serviceOptions = [...services.map((s) => s.title), ...otherInquiries];

// Small, editable contact notes (could move to src/data/site.js later).
const contactNotes = {
    replyTime: 'I usually reply within 1–2 days.',
    city: 'Davao',
    timeZone: 'Asia/Manila',
};

/** "It's 7:54 PM in Davao" — rendered after mount (no SSR mismatch), refreshed each 30s. */
function LocalTime() {
    const [time, setTime] = useState('');
    useEffect(() => {
        const fmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: contactNotes.timeZone });
        const tick = () => setTime(fmt.format(new Date()));
        tick();
        const id = setInterval(tick, 30000);
        return () => clearInterval(id);
    }, []);
    return (
        <p className="flex min-h-6 items-center gap-2.5 text-sm text-muted">
            <Clock className="h-4 w-4 shrink-0 text-purple-text" aria-hidden="true" />
            {time && (
                <span>
                    It&apos;s <span className="font-semibold text-purple-text tabular-nums">{time}</span> in {contactNotes.city}
                </span>
            )}
        </p>
    );
}

const icons = {
    github: 'M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.9.6-3.5-1.2-3.5-1.2-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.6 1 1.6 1 .9 1.5 2.4 1.1 3 .8.1-.7.4-1.1.6-1.4-2.3-.3-4.7-1.1-4.7-5a3.9 3.9 0 0 1 1-2.7c-.1-.2-.4-1.3.1-2.7 0 0 .9-.3 2.8 1a9.8 9.8 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.5.1 2.7a3.9 3.9 0 0 1 1 2.7c0 3.9-2.4 4.7-4.7 5 .4.3.7 1 .7 2v3c0 .3.2.6.7.5A10 10 0 0 0 12 2z',
    linkedin: 'M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6h.1c.5-.9 1.6-1.9 3.3-1.9 3.6 0 4.3 2.4 4.3 5.4v6.4zM5.3 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2zM7.1 20.5H3.5V9h3.6v11.5zM22 0H2C.9 0 0 .9 0 2v20c0 1.1.9 2 2 2h20c1.1 0 2-.9 2-2V2c0-1.1-.9-2-2-2z',
    facebook: 'M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.2-1.6 1.5-1.6H17V4.8c-.4-.1-1.4-.2-2.6-.2-2.6 0-4.3 1.6-4.3 4.5V11H7.5v3h2.6v8h3.4z',
    instagram: 'M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm0 1.9A3.9 3.9 0 0 0 3.9 7.8v8.4a3.9 3.9 0 0 0 3.9 3.9h8.4a3.9 3.9 0 0 0 3.9-3.9V7.8a3.9 3.9 0 0 0-3.9-3.9H7.8zm8.8 1.4a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.9a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2z',
};

function BrandIcon({ name }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 shrink-0" aria-hidden="true">
            <path d={icons[name]} />
        </svg>
    );
}

const labelClass = 'block font-mono text-xs lg:text-[0.7rem] uppercase tracking-[0.2em] text-muted';
// Inputs sit on the surface colour with a text-tinted hairline, so they read clearly on
// the warm light-mode panel as well as in dark mode. Invalid styling only after interaction.
// `peer` drives the gold underline that draws in on focus (see <Ink />).
const inputClass =
    'peer block min-h-12 w-full rounded-xl border border-text/15 bg-surface px-4 py-3 font-sans text-base normal-case tracking-normal text-text placeholder:text-muted/90 lg:placeholder:text-muted/70 transition-colors hover:border-text/30 focus:border-gold/70 focus:outline-none user-invalid:border-red-500/70';

// A chosen service (picked here or sent from Services via `select-service`) wears a purple edge.
const selectedClass = inputClass.replace('border-text/15', 'border-purple-bright/70').replace('hover:border-text/30', 'hover:border-purple-bright');

/** Focus state: a gold line draws in left → right along the field's bottom edge. */
function Ink() {
    return (
        <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 bottom-0 h-0.5 origin-left scale-x-0 rounded-full bg-gold transition-transform duration-500 ease-out peer-focus:scale-x-100 motion-reduce:transition-none"
        />
    );
}

/** Magnetic pull toward the pointer on fine-pointer devices (no-op for touch / reduced motion). */
function useMagnetic(ref, active) {
    useEffect(() => {
        const el = ref.current;
        if (!el || !active || prefersReducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
        const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
        const move = (e) => {
            const r = el.getBoundingClientRect();
            xTo((e.clientX - (r.left + r.width / 2)) * 0.25);
            yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
        };
        const leave = () => {
            xTo(0);
            yTo(0);
        };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerleave', leave);
        return () => {
            el.removeEventListener('pointermove', move);
            el.removeEventListener('pointerleave', leave);
            gsap.killTweensOf(el);
            gsap.set(el, { clearProps: 'transform' });
        };
    }, [ref, active]);
}

// Under "Let's talk.": the gold line the paper plane writes (viewBox units; drawn by scroll).
const INK_PATH = 'M2 16 C 70 22, 170 21, 270 15 S 372 5, 398 2';
const INK_SAMPLES = 32;

const statusText = {
    idle: '',
    sending: 'Sending your message…',
    success: `Thanks! Your message was sent. ${contactNotes.replyTime}`,
    invalid: 'Please add your name, a valid email and a message.',
    error: 'Something went wrong sending your message. Please try again or email me directly.',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sends the message. With a Formspree ID set (src/data/site.js) it posts there; otherwise it
 * uses FormSubmit's AJAX endpoint, which needs a one-time activation (see site.js).
 * Resolves on success, throws on any failure (HTTP error, network error, timeout).
 */
async function sendMessage(to, fields) {
    const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined;
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };

    if (formspreeId) {
        const res = await fetch(`https://formspree.io/f/${formspreeId}`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ ...fields, _subject: `New portfolio inquiry from ${fields.name}` }),
            signal,
        });
        if (!res.ok) throw new Error(`Formspree responded ${res.status}`);
        return;
    }

    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(to)}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            ...fields,
            _subject: `New portfolio inquiry from ${fields.name}`,
            _template: 'table',
            _captcha: 'false',
            _honey: '',
        }),
        signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !(json.success === true || json.success === 'true')) {
        throw new Error(json.message || `FormSubmit responded ${res.status}`);
    }
}

export default function ContactSection({ profile }) {
    const [status, setStatus] = useState('idle');
    const [copied, setCopied] = useState(false);
    const [service, setService] = useState('');
    const copyTimer = useRef(null);
    const sectionRef = useRef(null);
    const successRef = useRef(null);
    const stageRef = useRef(null);
    const inkRef = useRef(null);
    const letterRef = useRef(null);
    const padRef = useRef(null);
    const sendRef = useRef(null);
    const email = profile?.email || profileData.email;

    // Shared with the paper plane (models/plane.js): GSAP writes the flight phases here, the
    // model reads them + the live anchors from measure() every frame.
    const [flight] = useState(() => ({ approach: 0, write: 0, glide: 0, launch: 0, appear: 1, measure: null }));
    const [buildFlight] = useState(() => (THREE, scene, camera) => buildPlane(THREE, scene, camera, flight));

    useEffect(() => () => clearTimeout(copyTimer.current), []);

    // "Discuss this project" buttons in ServicesSection pre-select a service here.
    useEffect(() => {
        const onSelect = (e) => setService(e.detail || '');
        window.addEventListener('select-service', onSelect);
        return () => window.removeEventListener('select-service', onSelect);
    }, []);

    // Anchors for the plane, in px relative to the sticky stage: the ink line under "Let's talk."
    // (sampled once along its length, mapped through its live screen matrix) and the launch pad
    // beside the Send button. While the form is swapped for the success panel the pad is gone,
    // so the pad's last offset from the card's bottom-right corner is reused.
    useEffect(() => {
        let samples = null;
        let padOff = { x: 96, y: 64 };
        flight.measure = () => {
            const box = stageRef.current;
            const path = inkRef.current;
            const card = letterRef.current;
            if (!box || !path || !card) return null;
            const m = path.getScreenCTM();
            if (!m) return null;
            if (!samples) {
                const len = path.getTotalLength();
                if (!len) return null;
                samples = Array.from({ length: INK_SAMPLES + 1 }, (_, i) => {
                    const p = path.getPointAtLength((len * i) / INK_SAMPLES);
                    return { x: p.x, y: p.y };
                });
            }
            const sr = box.getBoundingClientRect();
            const drop = window.innerWidth < 1024 ? 18 : 0; // smaller type: fly just under the line, clear of the letters
            const line = samples.map((p) => ({ x: m.a * p.x + m.c * p.y + m.e - sr.left, y: m.b * p.x + m.d * p.y + m.f - sr.top + drop }));
            const cr = card.getBoundingClientRect();
            const pad = padRef.current;
            if (pad) {
                const pr = pad.getBoundingClientRect();
                padOff = { x: cr.right - (pr.left + pr.width / 2), y: cr.bottom - (pr.top + pr.height / 2) };
            }
            return { w: sr.width, h: sr.height, line, dock: { x: cr.right - padOff.x - sr.left, y: cr.bottom - padOff.y - sr.top } };
        };
        return () => {
            flight.measure = null;
            gsap.killTweensOf(flight, 'launch,appear');
        };
    }, [flight]);

    // The plane carries the message: it takes off when a send succeeds, and glides back onto
    // the pad for "Send another".
    useEffect(() => {
        if (prefersReducedMotion()) return;
        if (status === 'success') {
            gsap.to(flight, { launch: 1, duration: 1.6, ease: 'power2.in', overwrite: 'auto' });
        } else if (status === 'idle' && flight.launch > 0) {
            gsap.killTweensOf(flight, 'launch');
            gsap.set(flight, { launch: 0 });
            gsap.fromTo(flight, { appear: 0 }, { appear: 1, duration: 0.9, ease: 'power2.out', overwrite: 'auto' });
        }
    }, [status, flight]);

    useMagnetic(sendRef, status !== 'success');

    // Scroll story (scrubbed, so it all reverses on scroll-up):
    //  1. the headline rises char by char out of a tilt;
    //  2. the paper plane swoops in and writes a gold line under "Let's talk." (the SVG draws in
    //     lockstep with the plane riding its tip);
    //  3. it dives and lands on the pad beside "Send message", waiting to carry the message. In the
    //     one-column layout that dive would cross the intro and the fields, so there it fades out
    //     at the end of the line and back in on the pad.
    // Plus: the form card opens flat like a letter, the info column swings in on Y, and the scene
    // dollies in / eases back under the footer. Reduced motion matches neither query: final state.
    useLayoutEffect(() => {
        const root = sectionRef.current;
        if (!root) return;
        const mm = gsap.matchMedia(root);
        const build = (mobile) => {
            const lines = Array.from(root.querySelectorAll('[data-line]'));
            const card = letterRef.current;
            const shade = root.querySelector('[data-letter-shade]');
            const info = root.querySelector('[data-info]');
            const split = SplitText.create(lines, { type: 'words,chars', aria: 'none' });

            const story = gsap.timeline({
                defaults: { ease: 'none' },
                scrollTrigger: { trigger: '#contact-title', start: 'top 85%', endTrigger: card, end: 'bottom 92%', scrub: 1 },
            })
                .fromTo(
                    split.chars,
                    {
                        yPercent: mobile ? 40 : 70,
                        rotateX: mobile ? -50 : -80,
                        opacity: 0,
                        transformOrigin: '50% 100%',
                        transformPerspective: mobile ? 700 : 1000,
                    },
                    { yPercent: 0, rotateX: 0, opacity: 1, ease: 'power3.out', duration: 0.12, stagger: { amount: 0.16 } },
                    0
                )
                .fromTo(inkRef.current, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.3 }, 0.32)
                .fromTo(flight, { write: 0 }, { write: 1, duration: 0.3 }, 0.32);
            if (mobile) {
                story
                    .fromTo(flight, { approach: 0 }, { approach: 1, duration: 0.01 }, 0.27)
                    .fromTo(flight, { appear: 0 }, { appear: 1, duration: 0.04 }, 0.28)
                    .to(flight, { appear: 0, duration: 0.07 }, 0.54)
                    .fromTo(flight, { glide: 0 }, { glide: 1, duration: 0.01 }, 0.68)
                    .to(flight, { appear: 1, duration: 0.08 }, 0.9);
            } else {
                story
                    .fromTo(flight, { approach: 0 }, { approach: 1, duration: 0.14, ease: 'sine.in' }, 0.18)
                    .fromTo(flight, { glide: 0 }, { glide: 1, duration: 0.38, ease: 'sine.inOut' }, 0.62);
            }

            // Scene layer, "the close-up" (on wrappers, so it never fights the element moves above).
            // ENTER: a dolly-in — the scene starts pulled back and dim, and settles to scale 1 as the
            // section's top travels from the viewport bottom to ~45%. The dim layer never takes clicks.
            // Desktop only: scaling the tall one-column section redraws all of it every frame on phones.
            if (!mobile) {
                gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 95%', end: 'top 50%', scrub: 1 } })
                    .fromTo(
                        card,
                        { rotateX: 38, z: -120, opacity: 0.4, transformOrigin: '50% 0%', transformPerspective: 1400 },
                        { rotateX: 0, z: 0, opacity: 1, ease: 'power2.out' },
                        0
                    )
                    .fromTo(shade, { opacity: 0.7 }, { opacity: 0, ease: 'power1.out' }, 0);

                gsap.fromTo(
                    info,
                    { rotateY: -12, x: 60, opacity: 0, transformOrigin: '0% 50%', transformPerspective: 1400 },
                    { rotateY: 0, x: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: info, start: 'top 95%', end: 'top 55%', scrub: 1 } }
                );

                gsap.timeline({ scrollTrigger: { trigger: root, start: 'top bottom', end: 'top 45%', scrub: 1 } })
                    .fromTo('[data-scene]', { scale: 0.88, transformOrigin: '50% 0%' }, { scale: 1, ease: 'power2.out' }, 0)
                    .fromTo('[data-scene-dim]', { opacity: 0.7 }, { opacity: 0, ease: 'power1.out' }, 0);

                // No exit fade: as the footer approaches, the scene eases back a touch (1 → 0.97) so the
                // footer's dome appears to rise over it. Only a 3% scale, so the content stays legible.
                gsap.fromTo(
                    '[data-scene-out]',
                    { scale: 1, transformOrigin: '50% 100%' },
                    { scale: 0.97, ease: 'none', scrollTrigger: { trigger: root, start: 'bottom 85%', end: 'bottom 35%', scrub: 1 } }
                );
            }

            return () => split.revert();
        };
        mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => build(false));
        mm.add('(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)', () => build(true));
        return () => mm.revert();
    }, [flight]);

    const socials = [
        { key: 'github', name: 'GitHub', href: profile?.github },
        { key: 'linkedin', name: 'LinkedIn', href: profile?.linkedin },
        { key: 'facebook', name: 'Facebook', href: profile?.facebook },
        { key: 'instagram', name: 'Instagram', href: profile?.instagram },
    ].filter((s) => s.href);

    const copyEmail = async () => {
        try {
            await navigator.clipboard.writeText(email);
        } catch {
            // Fallback for browsers without the async clipboard API.
            const field = document.createElement('textarea');
            field.value = email;
            field.setAttribute('readonly', '');
            field.style.position = 'absolute';
            field.style.left = '-9999px';
            document.body.appendChild(field);
            field.select();
            document.execCommand('copy');
            field.remove();
        }
        setCopied(true);
        clearTimeout(copyTimer.current);
        copyTimer.current = setTimeout(() => setCopied(false), 2000);
    };

    const onSubmit = async (event) => {
        event.preventDefault();
        if (status === 'sending') return; // no double submits
        const form = event.currentTarget;
        const data = new FormData(form);

        if (data.get('_gotcha')) return; // honeypot filled: a bot, silently skip

        const fields = {
            name: String(data.get('name') ?? '').trim(),
            email: String(data.get('email') ?? '').trim(),
            message: String(data.get('message') ?? '').trim(),
            service: service || 'Not specified',
        };
        if (!fields.name || !EMAIL_RE.test(fields.email) || !fields.message) {
            setStatus('invalid');
            return;
        }

        setStatus('sending');
        try {
            await sendMessage(email, fields);
            form.reset();
            setService('');
            setStatus('success');
        } catch {
            setStatus('error');
        }
    };

    const sending = status === 'sending';

    // Move focus to the confirmation so keyboard / screen-reader users land on it, and bring any
    // outcome to the middle of the screen (clear of the header and the phone keyboard).
    useEffect(() => {
        if (status === 'success') successRef.current?.focus({ preventScroll: true });
        if (!['success', 'error', 'invalid'].includes(status)) return;
        const el = status === 'success' ? successRef.current : document.getElementById(status === 'error' ? 'contact-error' : 'contact-status');
        el?.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }, [status]);

    return (
        <section ref={sectionRef} id="contact" aria-labelledby="contact-title" className="section overflow-clip">
            {/* Scene wrappers: [data-scene-out] eases back under the footer, [data-scene] dollies in. */}
            <div data-scene-out>
            <div data-scene className="relative">
            {/* Dim layer for the dolly-in; transparent at rest and never intercepts input. */}
            <span data-scene-dim aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 bg-bg opacity-0" />
            <div className="container-x">
                <header className="mb-10 md:mb-20">
                    <div className="flex items-center gap-4">
                        <span aria-hidden="true" className="text-outline font-display text-5xl leading-none md:text-6xl">
                            06
                        </span>
                        <span className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] text-gold-text">
                            Contact
                            <span aria-hidden="true" className="hidden h-px w-16 bg-line sm:block" />
                        </span>
                    </div>
                    <h2
                        id="contact-title"
                        aria-label="Got a project? Let's talk."
                        className="mt-6 font-display text-[clamp(3.5rem,12vw,10.5rem)] uppercase leading-[0.86] tracking-tight text-text"
                    >
                        <span className="block pb-[0.04em]">
                            <span data-line className="block">
                                Got a project?
                            </span>
                        </span>
                        <span className="block pb-[0.04em]">
                            <span className="relative inline-block">
                                <span data-line className="block text-gold-text">
                                    Let&apos;s talk.
                                </span>
                                {/* The line the paper plane writes; fully drawn without JS / with reduced motion. */}
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 400 24"
                                    fill="none"
                                    className="pointer-events-none absolute left-0 top-[94%] h-auto w-[112%] overflow-visible text-gold-text"
                                >
                                    <path ref={inkRef} d={INK_PATH} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                </svg>
                            </span>
                        </span>
                    </h2>
                    <p className="mt-10 max-w-xl text-muted md:mt-16 md:text-lg">
                        A system, an app, an automation — or an internship opening. Tell me what you&apos;re solving and we&apos;ll take it from there.
                    </p>
                    <p className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-line bg-elev px-4 py-2 text-sm font-medium text-text max-sm:border-0 max-sm:bg-transparent max-sm:p-0">
                        <span aria-hidden="true" className="relative flex h-2.5 w-2.5 shrink-0">
                            <span className="absolute inset-0 rounded-full bg-emerald-500/40 blur-[3px]" />
                            <span className="relative h-2.5 w-2.5 rounded-full bg-emerald-500" />
                        </span>
                        Available for freelance projects &amp; internships
                    </p>
                </header>

                <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
                    <div ref={letterRef} data-letter className="relative overflow-hidden rounded-[1.25rem] border border-line bg-elev">
                        {/* Fold shading: fades out as the card opens flat; never intercepts clicks. */}
                        <span data-letter-shade aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-linear-to-b from-transparent to-bg opacity-0" />
                        {status === 'success' ? (
                            <div className="relative flex min-h-[28rem] flex-col items-start justify-center p-6 md:p-10">
                                <span className="grid h-14 w-14 place-items-center rounded-full bg-gold text-on-gold">
                                    <CircleCheck className="h-7 w-7" aria-hidden="true" />
                                </span>
                                <h3 ref={successRef} tabIndex={-1} className="mt-6 font-display text-4xl uppercase leading-[0.95] tracking-tight text-text focus:outline-none md:text-5xl">
                                    Message <span className="text-gold-text">sent.</span>
                                </h3>
                                <p className="mt-4 max-w-md text-muted">
                                    Thanks for reaching out — it landed in my inbox. {contactNotes.replyTime}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setStatus('idle')}
                                    className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-5 text-sm font-semibold text-text transition hover:border-gold hover:text-gold-text"
                                >
                                    <RotateCcw className="h-4 w-4" aria-hidden="true" /> Send another
                                </button>
                            </div>
                        ) : (
                        <form onSubmit={onSubmit} aria-describedby="contact-status" aria-busy={sending} className="relative p-5 pt-6 sm:p-6 sm:pt-8 md:p-10 md:pt-12">
                            <div className="grid gap-5 sm:grid-cols-2">
                                <label className={labelClass}>
                                    Name
                                    <span className="relative mt-2 block">
                                        <input name="name" type="text" required autoComplete="name" autoCapitalize="words" placeholder="Your name" className={inputClass} />
                                        <Ink />
                                    </span>
                                </label>
                                <label className={labelClass}>
                                    Email
                                    <span className="relative mt-2 block">
                                        <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={inputClass} />
                                        <Ink />
                                    </span>
                                </label>
                            </div>
                            <label className={`${labelClass} mt-5`}>
                                What do you need?
                                <span className="relative mt-2 block">
                                    <select
                                        name="service"
                                        value={service}
                                        onChange={(e) => setService(e.target.value)}
                                        className={`${service ? selectedClass : inputClass} cursor-pointer appearance-none pr-11`}
                                    >
                                        <option value="">Choose one (optional)</option>
                                        {serviceOptions.map((option) => (
                                            <option key={option} value={option}>
                                                {option}
                                            </option>
                                        ))}
                                    </select>
                                    <Ink />
                                    <ChevronDown className={`pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 ${service ? 'text-purple-text' : 'text-muted'}`} aria-hidden="true" />
                                </span>
                            </label>
                            <label className={`${labelClass} mt-5`}>
                                Message
                                <span className="relative mt-2 block">
                                    <textarea
                                        name="message"
                                        required
                                        rows={6}
                                        placeholder="What are you trying to solve? A rough idea, deadline or budget helps."
                                        className={`${inputClass} resize-y`}
                                    ></textarea>
                                    <Ink />
                                </span>
                            </label>

                            {/* Honeypot: hidden from people, tempting for bots. */}
                            <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
                                <label>
                                    Leave this empty
                                    <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" />
                                </label>
                            </div>

                            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-4">
                                <button
                                    ref={sendRef}
                                    type="submit"
                                    disabled={sending}
                                    className="inline-flex min-h-13 items-center gap-2 overflow-hidden rounded-full bg-gold px-7 text-base font-semibold text-on-gold btn-glow sm:px-8 transition-[filter,opacity] hover:brightness-110 disabled:cursor-wait disabled:opacity-70"
                                >
                                    {/* The icon flies off while sending, and is back for the next one. */}
                                    <Send
                                        className={`h-4 w-4 transition duration-500 ease-out motion-reduce:transition-none ${sending ? 'translate-x-4 -translate-y-4 opacity-0' : ''}`}
                                        aria-hidden="true"
                                    />
                                    {sending ? 'Sending…' : 'Send message'}
                                </button>
                                <p id="contact-status" role="status" aria-live="polite" className={`min-w-0 flex-1 basis-48 text-sm max-sm:order-last max-sm:basis-full ${status === 'invalid' ? 'text-text' : 'text-muted'}`}>
                                    {status !== 'error' && statusText[status]}
                                </p>
                                {/* Launch pad: the paper plane lands here and takes off when the message is sent.
                                    With reduced motion (no 3D) a still plane marks the spot. */}
                                <span ref={padRef} aria-hidden="true" className="ml-auto grid h-12 w-16 shrink-0 sm:w-20 place-items-center md:h-14 md:w-28">
                                    <Send className="hidden h-6 w-6 text-gold-text motion-reduce:block" />
                                </span>
                            </div>
                            {status === 'error' && (
                                <div id="contact-error" role="alert" className="mt-6 flex gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm leading-relaxed text-text">
                                    <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-500" aria-hidden="true" />
                                    <p>
                                        {statusText.error}{' '}
                                        <a href={`mailto:${email}`} className="font-semibold text-gold-text underline underline-offset-4">
                                            {email}
                                        </a>
                                    </p>
                                </div>
                            )}
                        </form>
                        )}
                    </div>

                    <div data-info className="rise flex flex-col gap-6">
                        <div className="card p-5 sm:p-6 md:p-8">
                            <p className={labelClass}>Email</p>
                            <div className="mt-2 flex flex-wrap items-center gap-3">
                                <a
                                    href={`mailto:${email}`}
                                    className="inline-flex min-h-11 min-w-0 items-center gap-2 break-all text-[1.05rem] font-semibold sm:text-lg text-text underline-offset-4 hover:text-gold-text hover:underline"
                                >
                                    <Mail className="h-4 w-4 shrink-0 text-gold-text" aria-hidden="true" />
                                    {email}
                                </a>
                                <button
                                    type="button"
                                    onClick={copyEmail}
                                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-sm font-semibold text-text transition hover:border-gold hover:text-gold-text"
                                >
                                    {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                                    {copied ? 'Copied!' : 'Copy'}
                                </button>
                                <span className="sr-only" aria-live="polite">
                                    {copied ? 'Email address copied to clipboard' : ''}
                                </span>
                            </div>
                            <div className="mt-4 space-y-2 border-t border-line pt-4">
                                <LocalTime />
                                <p className="flex items-center gap-2.5 text-sm text-muted">
                                    <Send className="h-4 w-4 shrink-0 text-gold-text" aria-hidden="true" />
                                    {contactNotes.replyTime}
                                </p>
                            </div>

                            <p className={`${labelClass} mt-8`}>Elsewhere</p>
                            <ul className="mt-3 grid grid-cols-2 gap-2">
                                {socials.map((social) => (
                                    <li key={social.key}>
                                        <a
                                            href={social.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="group flex min-h-12 items-center gap-2.5 rounded-xl border border-line px-3.5 text-sm font-semibold text-text transition hover:border-purple-bright hover:bg-surface hover:text-purple-text"
                                        >
                                            <span className="text-gold-text">
                                                <BrandIcon name={social.key} />
                                            </span>
                                            {social.name}
                                            <ArrowUpRight className="ml-auto hidden h-4 w-4 shrink-0 text-muted transition sm:block group-hover:text-purple-text" aria-hidden="true" />
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <a
                            href={resumeHref}
                            className="group relative flex min-h-36 flex-1 flex-col justify-between gap-6 overflow-hidden rounded-[1.25rem] bg-gold p-6 text-on-gold transition hover:-translate-y-0.5 hover:brightness-105 md:p-8"
                        >
                            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 bg-purple" />
                            <span className="font-mono text-xs uppercase tracking-[0.24em] opacity-70 lg:text-[0.7rem]">PDF · Updated résumé</span>
                            <span className="flex items-end justify-between gap-4">
                                <span className="font-display text-4xl uppercase leading-[0.9] tracking-tight md:text-5xl">
                                    Download
                                    <br />
                                    Résumé
                                </span>
                                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-on-gold text-gold transition group-hover:translate-y-1">
                                    <Download className="h-6 w-6" aria-hidden="true" />
                                </span>
                            </span>
                        </a>
                    </div>
                </div>
            </div>
            </div>
            </div>
            {/* Paper plane: a viewport-sized sticky canvas over the section (sticky works because the
                section clips with overflow: clip, not hidden). Decorative, never takes input; off
                for reduced motion, where the ink line is simply drawn and the pad shows a still plane. */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 motion-reduce:hidden">
                <div ref={stageRef} className="sticky top-0 h-svh w-full">
                    <MiniStage build={buildFlight} label="Paper plane" className="absolute inset-0" />
                </div>
            </div>
        </section>
    );
}
