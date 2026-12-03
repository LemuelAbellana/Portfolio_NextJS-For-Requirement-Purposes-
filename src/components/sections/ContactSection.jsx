'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, ChevronDown, CircleAlert, CircleCheck, Clock, Copy, Download, Mail, RotateCcw, Send } from 'lucide-react';
import Reveal from '@/components/ui/Reveal';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { formspreeId, resumeHref } from '@/data/site';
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
            <Clock className="h-4 w-4 shrink-0 text-gold-text" aria-hidden="true" />
            {time && (
                <span>
                    It&apos;s <span className="font-semibold text-text tabular-nums">{time}</span> in {contactNotes.city}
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

const labelClass = 'block font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted';
// Inputs sit on the surface colour with a text-tinted hairline, so they read clearly on
// the warm light-mode panel as well as in dark mode. Invalid styling only after interaction.
const inputClass =
    'mt-2 block min-h-12 w-full rounded-xl border border-text/15 bg-surface px-4 py-3 font-sans text-base normal-case tracking-normal text-text placeholder:text-muted/70 transition-colors hover:border-text/30 focus:border-gold focus:outline-none user-invalid:border-red-500/70';

const statusText = {
    idle: '',
    sending: 'Sending your message…',
    success: `Thanks! Your message was sent. ${contactNotes.replyTime}`,
    error: 'Something went wrong sending your message. Please try again or email me directly.',
    mailto: 'Opening your email app with the message filled in…',
};

export default function ContactSection({ profile }) {
    const [status, setStatus] = useState('idle');
    const [copied, setCopied] = useState(false);
    const [service, setService] = useState('');
    const copyTimer = useRef(null);
    const headRef = useRef(null);
    const successRef = useRef(null);
    const email = profile?.email ?? '';

    useEffect(() => () => clearTimeout(copyTimer.current), []);

    // "Discuss this project" buttons in ServicesSection pre-select a service here.
    useEffect(() => {
        const onSelect = (e) => setService(e.detail || '');
        window.addEventListener('select-service', onSelect);
        return () => window.removeEventListener('select-service', onSelect);
    }, []);

    // Headline lines rise out of their masks once.
    useEffect(() => {
        if (prefersReducedMotion() || !headRef.current) return;
        const ctx = gsap.context(() => {
            gsap.from('[data-line]', {
                yPercent: 110,
                duration: 1,
                ease: 'power4.out',
                stagger: 0.12,
                scrollTrigger: { trigger: headRef.current, start: 'top 80%', once: true },
            });
        }, headRef);
        return () => ctx.revert();
    }, []);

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
        const form = event.currentTarget;
        const data = new FormData(form);

        if (data.get('_gotcha')) return; // bot

        if (!formspreeId) {
            const topic = data.get('service') ? ` — ${data.get('service')}` : '';
            const subject = `Portfolio inquiry from ${data.get('name')}${topic}`;
            const body = `${data.get('message')}\n\n— ${data.get('name')} (${data.get('email')})`;
            setStatus('mailto');
            window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
            return;
        }

        setStatus('sending');
        try {
            const res = await fetch(`https://formspree.io/f/${formspreeId}`, {
                method: 'POST',
                headers: { Accept: 'application/json' },
                body: data,
            });
            if (!res.ok) throw new Error(`Formspree responded ${res.status}`);
            form.reset();
            setService('');
            setStatus('success');
        } catch {
            setStatus('error');
        }
    };

    const sending = status === 'sending';

    // Move focus to the confirmation so keyboard / screen-reader users land on it.
    useEffect(() => {
        if (status === 'success') successRef.current?.focus();
    }, [status]);

    return (
        <section id="contact" aria-labelledby="contact-title" className="section overflow-hidden">
            <div className="container-x">
                <header ref={headRef} className="mb-14 md:mb-20">
                    <div className="flex items-center gap-4">
                        <span aria-hidden="true" className="text-outline font-display text-5xl leading-none md:text-6xl">
                            06
                        </span>
                        <span className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.28em] text-gold-text">
                            Contact
                            <span aria-hidden="true" className="trim-thin hidden w-16 sm:block" />
                        </span>
                    </div>
                    <h2 id="contact-title" className="mt-6 font-display text-[clamp(3.5rem,12vw,10.5rem)] uppercase leading-[0.86] tracking-tight text-text">
                        <span className="block overflow-hidden pb-[0.04em]">
                            <span data-line className="block">
                                Got a project?
                            </span>
                        </span>
                        <span className="block overflow-hidden pb-[0.04em]">
                            <span data-line className="block text-gold-text">
                                Let&apos;s talk.
                            </span>
                        </span>
                    </h2>
                    <p className="mt-6 max-w-xl text-muted md:text-lg">
                        A system, an app, an automation — or an internship opening. Tell me what you&apos;re solving and we&apos;ll take it from there.
                    </p>
                </header>

                <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
                    <Reveal>
                        <div className="relative overflow-hidden rounded-[1.25rem] border border-line bg-elev">
                            <div aria-hidden="true" className="trim absolute inset-x-0 top-0" />
                            {status === 'success' ? (
                                <div className="flex min-h-[28rem] flex-col items-start justify-center p-6 md:p-10">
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
                            <form onSubmit={onSubmit} aria-describedby="contact-status" className="p-6 pt-8 md:p-10 md:pt-12">
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <label className={labelClass}>
                                        Name
                                        <input name="name" type="text" required autoComplete="name" placeholder="Your name" className={inputClass} />
                                    </label>
                                    <label className={labelClass}>
                                        Email
                                        <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={inputClass} />
                                    </label>
                                </div>
                                <label className={`${labelClass} mt-5`}>
                                    What do you need?
                                    <span className="relative block">
                                        <select
                                            name="service"
                                            value={service}
                                            onChange={(e) => setService(e.target.value)}
                                            className={`${inputClass} cursor-pointer appearance-none pr-11`}
                                        >
                                            <option value="">Choose one (optional)</option>
                                            {serviceOptions.map((option) => (
                                                <option key={option} value={option}>
                                                    {option}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 mt-1 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                                    </span>
                                </label>
                                <label className={`${labelClass} mt-5`}>
                                    Message
                                    <textarea
                                        name="message"
                                        required
                                        rows={6}
                                        placeholder="What are you trying to solve? A rough idea, deadline or budget helps."
                                        className={`${inputClass} resize-y`}
                                    ></textarea>
                                </label>

                                {/* Honeypot: hidden from people, tempting for bots. */}
                                <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
                                    <label>
                                        Leave this empty
                                        <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" />
                                    </label>
                                </div>

                                <div className="mt-8 flex flex-wrap items-center gap-4">
                                    <button
                                        type="submit"
                                        disabled={sending}
                                        className="inline-flex min-h-13 items-center gap-2 rounded-full bg-gold px-8 text-base font-semibold text-on-gold btn-glow transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-wait disabled:opacity-70"
                                    >
                                        <Send className="h-4 w-4" aria-hidden="true" />
                                        {sending ? 'Sending…' : 'Send message'}
                                    </button>
                                    <p id="contact-status" role="status" aria-live="polite" className="text-sm text-muted">
                                        {status !== 'error' && statusText[status]}
                                    </p>
                                </div>
                                {status === 'error' && (
                                    <div role="alert" className="mt-6 flex gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm leading-relaxed text-text">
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
                    </Reveal>

                    <Reveal delay={0.1} className="flex flex-col gap-6">
                        <div className="card p-6 md:p-8">
                            <p className="flex items-center gap-2.5 text-sm font-medium text-text">
                                <span aria-hidden="true" className="relative flex h-2.5 w-2.5">
                                    <span className="absolute inset-0 rounded-full bg-emerald-500/40 blur-[3px]" />
                                    <span className="relative h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                </span>
                                Available for freelance projects &amp; internships
                            </p>

                            <p className={`${labelClass} mt-8`}>Email</p>
                            <div className="mt-2 flex flex-wrap items-center gap-3">
                                <a
                                    href={`mailto:${email}`}
                                    className="inline-flex min-h-11 min-w-0 items-center gap-2 break-all text-lg font-semibold text-text underline-offset-4 hover:text-gold-text hover:underline"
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
                                            className="group flex min-h-12 items-center gap-2.5 rounded-xl border border-line px-3.5 text-sm font-semibold text-text transition hover:border-gold hover:text-gold-text"
                                        >
                                            <span className="text-gold-text">
                                                <BrandIcon name={social.key} />
                                            </span>
                                            {social.name}
                                            <ArrowUpRight className="ml-auto h-4 w-4 text-muted transition group-hover:text-gold-text" aria-hidden="true" />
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
                            <span className="font-mono text-[0.7rem] uppercase tracking-[0.24em] opacity-70">PDF · Updated résumé</span>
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
                    </Reveal>
                </div>
            </div>
        </section>
    );
}
