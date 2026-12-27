'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, Download, Mail, MessageCircle, Phone, QrCode, RotateCcw, Share2, UserPlus } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Button from '@/components/ui/Button';
import BackLink from '@/components/ui/BackLink';
import Logo, { LOGO_ACCENT_D, LOGO_INK_D } from '@/components/ui/Logo';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { qrMatrix, qrSvgPath } from '@/lib/qr';
import { navLinks, siteUrl } from '@/data/site';
import { playerCard } from '@/data/hero';

const SOCIALS = [
    ['LinkedIn', 'linkedin'],
    ['GitHub', 'github'],
    ['Instagram', 'instagram'],
    ['Facebook', 'facebook'],
];

// A bare domain (e.g. the 'https://x.com' placeholder) is not a real profile — leave it out.
const isProfileUrl = (url) => {
    try {
        return new URL(url).pathname.replace(/\/+$/, '') !== '';
    } catch {
        return false;
    }
};

// Local PH mobile numbers (09…) → international (+639…) so the link works from any country.
const intlPhone = (phone) => {
    const digits = String(phone || '').replace(/[^\d+]/g, '');
    return digits.startsWith('0') ? `+63${digits.slice(1)}` : digits;
};

const prettyUrl = siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');

// ---- QR (ECL Q so the centre logo knock-out stays scannable) ----
function buildQr() {
    const matrix = qrMatrix(siteUrl, { ecl: 'Q' }).map((row) => row.slice());
    const n = matrix.length;
    const k = Math.round(n * 0.3) | 1; // odd so it centres; ≈ 11% of the area (< 15%)
    const start = (n - k) / 2;
    for (let y = start; y < start + k; y++) for (let x = start; x < start + k; x++) matrix[y][x] = false;
    const margin = 4;
    const { size, d } = qrSvgPath(matrix, { margin });
    // Logo tile: one light module of padding inside the knock-out.
    return { size, d, tile: { x: start + margin + 1, y: start + margin + 1, s: k - 2 } };
}

// Standalone SVG for download (fixed print colours: dark on white, mark on a dark tile).
function qrFile({ size, d, tile }) {
    const pad = tile.s * 0.14;
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size * 16}" height="${size * 16}" shape-rendering="crispEdges">
<title>${prettyUrl}</title>
<rect width="${size}" height="${size}" fill="#ffffff"/>
<path fill="#0a0a0a" d="${d}"/>
<rect x="${tile.x}" y="${tile.y}" width="${tile.s}" height="${tile.s}" rx="${tile.s * 0.2}" fill="#0a0a0a"/>
<svg x="${tile.x + pad}" y="${tile.y + pad}" width="${tile.s - pad * 2}" height="${tile.s - pad * 2}" viewBox="0 0 64 64" shape-rendering="geometricPrecision">
<path fill="#7a4cc2" d="${LOGO_INK_D}"/><path fill="#fdb927" d="${LOGO_ACCENT_D}"/>
</svg>
</svg>
`;
}

// ---- vCard 3.0 (only fields present in the data) ----
const esc = (v) => String(v).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

function buildVCard(profile, socials) {
    const parts = profile.name.split(' ');
    const family = parts.pop();
    const [given = '', ...middle] = parts;
    const city = profile.location?.split(',').pop()?.trim();
    const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${esc(family)};${esc(given)};${esc(middle.join(' '))};;`,
        `FN:${esc(profile.name)}`,
        profile.title && `TITLE:${esc(profile.title)}`,
        profile.email && `EMAIL;TYPE=INTERNET,PREF:${profile.email}`,
        profile.phone && `TEL;TYPE=CELL,VOICE:${intlPhone(profile.phone)}`,
        city && `ADR;TYPE=WORK:;;;${esc(city)};;;Philippines`,
        `URL:${siteUrl}`,
        ...socials.map(([label, url]) => `X-SOCIALPROFILE;TYPE=${label.toLowerCase()}:${url}`),
        profile.whatsapp && `X-SOCIALPROFILE;TYPE=whatsapp:${profile.whatsapp}`,
        'END:VCARD',
    ];
    return lines.filter(Boolean).join('\r\n') + '\r\n';
}

function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        window.prompt('Copy this link:', text); // clipboard blocked, e.g. in some in-app browsers
        return false;
    }
}

// Small NFC "waves" glyph (no brand marks).
function NfcGlyph({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 8.5a6 6 0 0 1 0 7" />
            <path d="M10 6a10 10 0 0 1 0 12" />
            <path d="M14 3.5a14 14 0 0 1 0 17" />
        </svg>
    );
}

// Quick-action tile: icon over label. Renders <a> for links, <button> for handlers.
const tileCls =
    'group flex h-full min-h-[4.75rem] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-surface/40 px-2 py-3 text-center text-xs font-medium text-text transition-colors duration-200 hover:border-purple-bright hover:bg-surface hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold';

function Tile({ href, onClick, icon: Icon, label, external, ...rest }) {
    const inner = (
        <>
            <Icon className="h-5 w-5 shrink-0 text-gold-text" aria-hidden="true" />
            <span className="leading-tight">{label}</span>
        </>
    );
    if (href) {
        return (
            <a href={href} className={tileCls} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
                {inner}
            </a>
        );
    }
    return (
        <button type="button" onClick={onClick} className={tileCls} {...rest}>
            {inner}
        </button>
    );
}

const face = 'absolute inset-0 overflow-hidden rounded-[1.75rem] border border-line bg-elev [backface-visibility:hidden] [-webkit-backface-visibility:hidden]';
// Pointer sheen (gold → purple), only while hovering; position follows --mx / --my set on the tilt wrapper.
const sheen = {
    background:
        'radial-gradient(60% 45% at var(--mx, 50%) var(--my, 30%), color-mix(in srgb, var(--gold) 14%, transparent), color-mix(in srgb, var(--purple-bright) 6%, transparent) 45%, transparent 75%)',
};

export default function CardView({ profile }) {
    const [flipped, setFlipped] = useState(false);
    const [nfc, setNfc] = useState(null); // null = unknown (SSR), false = unsupported, true = supported
    const [nfcState, setNfcState] = useState({ status: 'idle', msg: '' });
    const [flash, setFlash] = useState(''); // 'share' | 'link' — brief "Copied" feedback
    const stageRef = useRef(null);
    const tiltRef = useRef(null);
    const nfcAbort = useRef(null);
    const flashTimer = useRef(0);

    const qr = useMemo(buildQr, []);
    const socials = useMemo(() => SOCIALS.map(([label, key]) => [label, profile[key]]).filter(([, url]) => url && isProfileUrl(url)), [profile]);
    const [first, ...rest] = profile.name.split(' ');
    const lastName = rest.pop();
    const phone = profile.phone ? intlPhone(profile.phone) : '';

    useEffect(() => {
        setNfc('NDEFReader' in window);
        return () => {
            nfcAbort.current?.abort();
            clearTimeout(flashTimer.current);
        };
    }, []);

    // The card deals itself onto the table once on load.
    useLayoutEffect(() => {
        if (prefersReducedMotion() || !stageRef.current) return;
        const ctx = gsap.context(() => {
            gsap.from('[data-deal]', { rotationY: -24, rotationX: 10, y: 40, z: -160, opacity: 0, duration: 1.1, ease: 'power3.out' });
            gsap.from('[data-rise]', { y: 24, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06, delay: 0.25 });
        }, stageRef);
        return () => ctx.revert();
    }, []);

    const showFlash = (key) => {
        setFlash(key);
        clearTimeout(flashTimer.current);
        flashTimer.current = setTimeout(() => setFlash(''), 1800);
    };

    // Pointer tilt (±8°) + sheen position. Mouse / pen only — on touch the card just flips.
    const onMove = (e) => {
        if (e.pointerType === 'touch' || prefersReducedMotion() || !tiltRef.current) return;
        const r = tiltRef.current.getBoundingClientRect();
        const px = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
        const py = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1);
        const s = tiltRef.current.style;
        s.setProperty('--ry', `${(px - 0.5) * 16}deg`);
        s.setProperty('--rx', `${(0.5 - py) * 16}deg`);
        s.setProperty('--mx', `${(flipped ? 1 - px : px) * 100}%`);
        s.setProperty('--my', `${py * 100}%`);
    };
    const onLeave = () => {
        const s = tiltRef.current?.style;
        s?.setProperty('--rx', '0deg');
        s?.setProperty('--ry', '0deg');
    };

    const flip = () => setFlipped((f) => !f);
    // On phones the tile sits below the card: bring the card back so the QR is actually seen.
    const flipInView = () => {
        flip();
        const smooth = prefersReducedMotion() ? 'auto' : 'smooth';
        tiltRef.current?.parentElement.scrollIntoView({ block: window.innerHeight < 600 ? 'center' : 'nearest', behavior: smooth });
    };
    const onCardKey = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            flip();
        }
    };

    const saveContact = () => download('lemuel-abellana.vcf', buildVCard(profile, socials), 'text/vcard;charset=utf-8');
    const downloadQr = () => download('lemuel-abellana-qr.svg', qrFile(qr), 'image/svg+xml');

    const share = async () => {
        if (navigator.share) {
            try {
                await navigator.share({ title: profile.name, text: `${profile.name} — ${profile.title}`, url: siteUrl });
                return;
            } catch (err) {
                if (err?.name === 'AbortError') return; // user closed the sheet
            }
        }
        if (await copyText(siteUrl)) showFlash('share');
    };

    const copyLink = async () => {
        if (await copyText(siteUrl)) showFlash('link');
    };

    const writeNfc = async () => {
        if (nfcState.status === 'writing') {
            nfcAbort.current?.abort();
            return;
        }
        const ctrl = new AbortController();
        nfcAbort.current = ctrl;
        setNfcState({ status: 'writing', msg: 'Hold a tag near your phone…' });
        try {
            await new window.NDEFReader().write({ records: [{ recordType: 'url', data: siteUrl }] }, { signal: ctrl.signal });
            setNfcState({ status: 'done', msg: 'Written — tap the tag to test it.' });
        } catch (err) {
            const msg = {
                AbortError: '',
                NotAllowedError: 'NFC permission was blocked. Allow it for this site and try again.',
                NotSupportedError: 'This tag can’t hold a link. Try an NTAG213/215/216 sticker.',
                NotReadableError: 'Couldn’t reach the NFC reader. Is NFC switched on?',
                NetworkError: 'The tag moved away too soon. Hold it still and try again.',
            }[err?.name];
            setNfcState(msg === '' ? { status: 'idle', msg: '' } : { status: 'error', msg: msg ?? 'Couldn’t write the tag. Try again.' });
        } finally {
            if (nfcAbort.current === ctrl) nfcAbort.current = null;
        }
    };

    return (
        <>
            <Navbar links={navLinks} />

            <main id="main-content" className="relative overflow-x-clip pb-20 pt-24 md:pb-28 md:pt-32">
                <div ref={stageRef} className="container-x">
                    <div data-rise className="mx-auto max-w-[56rem]">
                        <BackLink href="/" section="Card" />
                    </div>

                    <div className="mx-auto mt-6 grid max-w-[56rem] grid-cols-1 gap-12 md:mt-10 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:items-start md:gap-16">
                        {/* ---------- The card ---------- */}
                        <div className="mx-auto w-full max-w-[22rem] md:sticky md:top-28 [@media(max-height:600px)]:static">
                            <h1 className="sr-only">
                                {profile.name} — digital business card
                            </h1>
                            <div className="scroll-mt-24 [perspective:1600px]" onPointerMove={onMove} onPointerLeave={onLeave}>
                                <div
                                    ref={tiltRef}
                                    className="group transition-transform duration-300 ease-out [transform-style:preserve-3d] motion-reduce:transition-none"
                                    style={{ transform: 'rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))' }}
                                >
                                    <div data-deal className="[transform-style:preserve-3d]">
                                        <div
                                            role="button"
                                            tabIndex={0}
                                            aria-pressed={flipped}
                                            aria-label={flipped ? 'Business card, QR side. Press to show the front.' : 'Business card. Press to show the QR code.'}
                                            onClick={flip}
                                            onKeyDown={onCardKey}
                                            className="relative block aspect-[5/8] w-full cursor-pointer rounded-[1.75rem] shadow-card outline-none transition-transform duration-[800ms] ease-[cubic-bezier(0.2,0.75,0.2,1)] [transform-style:preserve-3d] focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-4 focus-visible:ring-offset-bg motion-reduce:transition-none"
                                            style={{ transform: `rotateY(${flipped ? 180 : 0}deg)` }}
                                        >
                                            {/* Front */}
                                            <div className={face} aria-hidden={flipped}>
                                                <div
                                                    aria-hidden="true"
                                                    className="absolute inset-0"
                                                    style={{ background: 'radial-gradient(80% 55% at 0% 0%, color-mix(in srgb, var(--purple) 26%, transparent), transparent 70%)' }}
                                                />
                                                {/* Court lines: free-throw circle + lane, cropped by the card edge. */}
                                                <svg aria-hidden="true" viewBox="0 0 200 320" className="absolute inset-0 h-full w-full text-line" fill="none" stroke="currentColor" strokeWidth="1.2" preserveAspectRatio="xMidYMid slice">
                                                    <circle cx="200" cy="120" r="70" />
                                                    <path d="M200 50H130V190H200" />
                                                    <circle cx="200" cy="120" r="150" strokeDasharray="4 6" />
                                                </svg>
                                                <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={sheen} />

                                                <div className="relative flex h-full flex-col p-6 sm:p-7">
                                                    <div className="flex items-start justify-between">
                                                        <Logo className="h-12 w-12" />
                                                        <span className="font-mono text-xs uppercase tracking-[0.2em] lg:text-[0.65rem] lg:tracking-[0.28em] text-muted">Digital card</span>
                                                    </div>

                                                    <div className="mt-auto">
                                                        <p className="font-display text-[clamp(2.75rem,14vw,3.6rem)] uppercase leading-[0.9] tracking-tight text-text">
                                                            {first} {rest.join(' ')}
                                                            <span className="block text-gold-text">{lastName}</span>
                                                        </p>
                                                        <p className="mt-4 text-sm font-semibold text-text">{profile.title}</p>
                                                        <p className="mt-1 text-sm leading-relaxed text-muted lg:text-xs lg:leading-relaxed">{playerCard.offer}</p>
                                                        <div className="trim-thin mt-5" />
                                                        <div className="mt-4 flex items-center justify-between font-mono text-xs uppercase tracking-[0.16em] lg:text-[0.65rem] lg:tracking-[0.24em]">
                                                            <span className="inline-flex items-center gap-2 text-gold-text">
                                                                <NfcGlyph className="h-4 w-4" />
                                                                Tap or scan
                                                            </span>
                                                            {playerCard?.baseValue && <span className="text-muted">{playerCard.baseValue}</span>}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Back */}
                                            <div className={face} style={{ transform: 'rotateY(180deg)' }} aria-hidden={!flipped}>
                                                <div
                                                    aria-hidden="true"
                                                    className="absolute inset-0"
                                                    style={{ background: 'radial-gradient(80% 55% at 100% 100%, color-mix(in srgb, var(--purple) 24%, transparent), transparent 70%)' }}
                                                />
                                                <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={sheen} />

                                                <div className="relative flex h-full flex-col items-center p-6 text-center sm:p-7">
                                                    <p className="font-mono text-xs uppercase tracking-[0.2em] lg:text-[0.65rem] lg:tracking-[0.28em] text-gold-text">Scan to open</p>
                                                    {/* Always dark-on-light (both themes) — inverted codes fail on some scanners. */}
                                                    <div className="my-auto w-full rounded-2xl bg-[var(--on-purple)] p-1 shadow-card">
                                                        <svg viewBox={`0 0 ${qr.size} ${qr.size}`} className="block h-auto w-full" role="img" aria-label={`QR code for ${prettyUrl}`}>
                                                            <path d={qr.d} fill="var(--on-gold)" shapeRendering="crispEdges" />
                                                            <rect x={qr.tile.x} y={qr.tile.y} width={qr.tile.s} height={qr.tile.s} rx={qr.tile.s * 0.2} fill="var(--on-gold)" />
                                                            <svg
                                                                x={qr.tile.x + qr.tile.s * 0.14}
                                                                y={qr.tile.y + qr.tile.s * 0.14}
                                                                width={qr.tile.s * 0.72}
                                                                height={qr.tile.s * 0.72}
                                                                viewBox="0 0 64 64"
                                                            >
                                                                <path fill="var(--purple-bright)" d={LOGO_INK_D} />
                                                                <path fill="var(--gold)" d={LOGO_ACCENT_D} />
                                                            </svg>
                                                        </svg>
                                                    </div>
                                                    <p className="break-all font-mono text-xs text-text">{prettyUrl}</p>
                                                    <p className="mt-2 font-mono text-xs uppercase tracking-[0.16em] lg:text-[0.6rem] lg:tracking-[0.24em] text-muted">Tap the card to flip</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ---------- Actions ---------- */}
                        <div className="mx-auto w-full max-w-[22rem] space-y-10 md:max-w-none md:pt-2">
                            {/* 1 · Intro */}
                            <div>
                                <p data-rise className="font-mono text-xs uppercase tracking-[0.28em] text-gold-text">
                                    Let&apos;s connect
                                </p>
                                <p data-rise className="mt-3 max-w-[34ch] text-sm leading-relaxed text-muted md:text-base">
                                    Save my details, scan the code, or tap your phone on my card to open the portfolio.
                                </p>
                            </div>

                            {/* 2 · Primary + quick actions */}
                            <div className="space-y-3">
                                <div data-rise>
                                    <Button onClick={saveContact} size="lg" className="w-full">
                                        <UserPlus /> Save contact
                                    </Button>
                                </div>
                                <ul data-rise aria-label="Quick actions" className="grid grid-cols-3 gap-2 sm:gap-3">
                                    <li>
                                        <Tile onClick={flipInView} icon={flipped ? RotateCcw : QrCode} label={flipped ? 'Show front' : 'Show QR'} aria-pressed={flipped} />
                                    </li>
                                    {profile.email && (
                                        <li>
                                            <Tile href={`mailto:${profile.email}`} icon={Mail} label="Email" />
                                        </li>
                                    )}
                                    {phone && (
                                        <li>
                                            <Tile href={`tel:${phone}`} icon={Phone} label="Call" />
                                        </li>
                                    )}
                                    {profile.whatsapp && (
                                        <li>
                                            <Tile href={profile.whatsapp} icon={MessageCircle} label="WhatsApp" external />
                                        </li>
                                    )}
                                    <li>
                                        <Tile onClick={share} icon={flash === 'share' ? Check : Share2} label={flash === 'share' ? 'Copied' : 'Share'} />
                                    </li>
                                    <li>
                                        <Tile onClick={downloadQr} icon={Download} label="Download QR" />
                                    </li>
                                </ul>
                                <span className="sr-only" aria-live="polite">
                                    {flash ? 'Link copied to clipboard' : ''}
                                </span>
                            </div>

                            {/* 3 · Socials */}
                            {socials.length > 0 && (
                                <section data-rise aria-labelledby="socials-title">
                                    <h2 id="socials-title" className="font-mono text-xs uppercase tracking-[0.28em] lg:text-[0.7rem] text-muted">
                                        Socials
                                    </h2>
                                    <ul className="mt-3 grid grid-cols-2 gap-x-6">
                                        {socials.map(([label, url]) => (
                                            <li key={label}>
                                                <a
                                                    href={url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="group flex min-h-12 items-center justify-between gap-2 border-b border-line text-sm font-medium text-text transition-colors hover:border-purple-bright hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                                                >
                                                    {label}
                                                    <ArrowUpRight
                                                        className="h-4 w-4 shrink-0 text-muted transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold-text motion-reduce:transition-none"
                                                        aria-hidden="true"
                                                    />
                                                    <span className="sr-only">(opens in a new tab)</span>
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            )}

                            {/* 4 · NFC */}
                            <section data-rise aria-labelledby="nfc-title" className="rounded-2xl border border-line bg-surface/50 p-5 sm:p-6">
                                <div className="flex items-center gap-3">
                                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-elev text-gold-text">
                                        <NfcGlyph className="h-4 w-4" />
                                    </span>
                                    <h2 id="nfc-title" className="font-semibold text-text">
                                        Write to NFC tag
                                    </h2>
                                </div>

                                {nfc ? (
                                    <>
                                        <p className="mt-4 text-sm leading-relaxed text-muted">Program a blank NFC sticker or card so one tap opens this portfolio.</p>
                                        <Button onClick={writeNfc} variant={nfcState.status === 'writing' ? 'outline' : 'purple'} className="mt-5 w-full">
                                            {nfcState.status === 'writing' ? 'Cancel' : nfcState.status === 'done' ? 'Write another tag' : 'Write to NFC tag'}
                                        </Button>
                                        <p
                                            role="status"
                                            className={`mt-3 flex min-h-5 items-center gap-2 text-sm ${nfcState.status === 'error' ? 'text-text' : nfcState.status === 'done' ? 'text-gold-text' : 'text-muted'}`}
                                        >
                                            {nfcState.status === 'done' && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                                            {nfcState.status === 'error' && <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />}
                                            {nfcState.msg}
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <p className="mt-4 text-sm leading-relaxed text-muted">
                                            NFC writing works in Chrome on Android — or program any NTAG215 sticker with this link:
                                        </p>
                                        <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-bg py-1.5 pl-3 pr-1.5">
                                            <code className="min-w-0 flex-1 truncate font-mono text-xs text-text">{siteUrl}</code>
                                            <button
                                                type="button"
                                                onClick={copyLink}
                                                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-text transition-colors hover:bg-surface hover:text-gold-text focus-visible:outline-2 focus-visible:outline-gold"
                                            >
                                                {flash === 'link' ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                                                {flash === 'link' ? 'Copied' : 'Copy'}
                                            </button>
                                        </div>
                                    </>
                                )}
                            </section>
                        </div>
                    </div>
                </div>
            </main>

            <Footer links={navLinks} profile={profile} />
        </>
    );
}
