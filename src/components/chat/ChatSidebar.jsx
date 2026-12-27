'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Mail, PanelLeftClose, PanelLeftOpen, SquarePen, Trash2 } from 'lucide-react';
import Logo from '@/components/ui/Logo';
import { profile } from '@/data/profile';
import { playerCard } from '@/data/hero';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold';
const iconBtn = `inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-text md:h-9 md:w-9 pointer-coarse:h-11 pointer-coarse:w-11 ${focusRing}`;
const EASE = 'ease-[cubic-bezier(0.22,1,0.36,1)]';

function Avatar({ size = 36 }) {
    const [failed, setFailed] = useState(!playerCard.photo);
    const cls = 'shrink-0 rounded-full border border-line';
    if (failed)
        return (
            <span className={`${cls} inline-flex items-center justify-center bg-surface`} style={{ width: size, height: size }}>
                <Logo className="h-1/2 w-1/2 text-text" />
            </span>
        );
    return (
        <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={playerCard.photo} alt="" width={size} height={size} onError={() => setFailed(true)} className={`${cls} object-cover [[data-theme=light]_&]:hidden`} style={{ width: size, height: size }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={playerCard.photoLight} alt="" width={size} height={size} onError={() => setFailed(true)} className={`${cls} hidden object-cover [[data-theme=light]_&]:inline`} style={{ width: size, height: size }} />
        </>
    );
}

/**
 * Left rail. Desktop: animates between a 272px panel and a 64px icon rail (width transition; the panel
 * keeps its width while clipped so text never reflows, and it fades/slides out while the rail fades in).
 * Mobile: an off-canvas drawer (the scrim lives in AskView).
 */
export default function ChatSidebar({ id, chats, activeId, collapsed, drawerOpen, isDesktop, animate, onNew, onSelect, onDelete, onClose, onExpand, panelRef }) {
    const collapseRef = useRef(null);
    const expandRef = useRef(null);
    const dur = animate ? `duration-[350ms] ${EASE} motion-reduce:transition-none` : 'transition-none';
    const panelHidden = isDesktop && collapsed;
    const railHidden = !isDesktop || !collapsed;

    // Hand focus across when the focused control disappears into the other state.
    const collapse = () => {
        onClose();
        if (isDesktop) requestAnimationFrame(() => expandRef.current?.focus());
    };
    const expand = () => {
        onExpand();
        requestAnimationFrame(() => collapseRef.current?.focus());
    };

    return (
        <aside
            id={id}
            ref={panelRef}
            aria-label="Conversations"
            className={`relative flex overflow-hidden border-line bg-elev max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-[70] max-md:w-[min(85vw,300px)] max-md:border-r max-md:shadow-card md:shrink-0 md:border-r ${
                animate ? `transition-[width,translate,visibility] ${dur}` : ''
            } ${collapsed ? 'md:w-16' : 'md:w-[272px]'} ${drawerOpen ? 'max-md:translate-x-0' : 'max-md:invisible max-md:-translate-x-full'}`}
        >
            {/* Full panel — fixed inner width so it is clipped, not squeezed, while the rail narrows. */}
            <div
                inert={panelHidden}
                className={`flex h-full w-full shrink-0 flex-col md:w-[272px] ${animate ? `transition-[opacity,translate] ${dur}` : ''} ${
                    panelHidden ? 'pointer-events-none -translate-x-4 opacity-0' : 'translate-x-0 opacity-100 md:delay-75'
                }`}
            >
                <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
                    <span className="flex min-w-0 items-center gap-2 pl-1.5">
                        <Logo className="h-6 w-6 shrink-0 text-text" />
                        <span className="truncate font-serif text-xl leading-none text-text">Ask Lemuel</span>
                    </span>
                    <button ref={collapseRef} type="button" onClick={collapse} aria-label="Close sidebar" aria-controls={id} aria-expanded="true" className={iconBtn}>
                        <PanelLeftClose className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                </div>

                <div className="px-3 pb-3">
                    <button
                        type="button"
                        onClick={onNew}
                        className={`flex h-11 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-text transition-colors hover:bg-surface md:h-9 pointer-coarse:h-11 ${focusRing}`}
                    >
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold text-on-gold">
                            <SquarePen className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        New chat
                    </button>
                </div>

                <nav aria-labelledby={`${id}-recents`} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3">
                    <h2 id={`${id}-recents`} className="px-2.5 pb-1.5 font-mono text-xs uppercase tracking-[0.2em] lg:text-[0.65rem] text-muted">
                        Recents
                    </h2>
                    {chats.length === 0 ? (
                        <p className="px-2.5 py-1.5 text-sm text-muted">Your conversations will appear here.</p>
                    ) : (
                        <ul className="space-y-0.5">
                            {chats.map((c) => {
                                const active = c.id === activeId;
                                return (
                                    <li key={c.id} className="group relative">
                                        <button
                                            type="button"
                                            onClick={() => onSelect(c.id)}
                                            aria-current={active ? 'page' : undefined}
                                            className={`block h-11 w-full truncate rounded-lg pr-11 pl-2.5 text-left text-sm transition-colors md:h-9 md:pr-9 pointer-coarse:h-11 pointer-coarse:pr-11 ${focusRing} ${
                                                active ? 'bg-surface text-text' : 'text-muted hover:bg-surface/70 hover:text-text'
                                            }`}
                                        >
                                            {c.title}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onDelete(c.id)}
                                            aria-label={`Delete chat: ${c.title}`}
                                            className={`absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-lg text-muted transition hover:text-purple-text md:w-9 md:pointer-fine:opacity-0 pointer-coarse:w-11 md:group-hover:opacity-100 md:focus-visible:opacity-100 ${focusRing}`}
                                        >
                                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </nav>

                <div className="flex items-center gap-3 border-t border-line p-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    <Avatar />
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-text">{profile.name}</p>
                        <p className="truncate text-xs text-muted">{profile.title}</p>
                    </div>
                    {/* replace: the open drawer has its own history entry (useBackToClose), which Back should skip. */}
                    <Link href="/#contact" replace={drawerOpen} aria-label={`Contact ${profile.name.split(' ')[0]}`} title="Contact" className={iconBtn}>
                        <Mail className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </div>
            </div>

            {/* Collapsed rail (desktop only). */}
            <div
                inert={railHidden}
                className={`absolute inset-y-0 left-0 hidden w-16 flex-col items-center gap-1 py-3 md:flex ${animate ? `transition-[opacity,translate] ${dur}` : ''} ${
                    railHidden ? 'pointer-events-none translate-x-2 opacity-0' : 'translate-x-0 opacity-100 md:delay-100'
                }`}
            >
                <span className="mb-1 inline-flex h-9 w-9 items-center justify-center" title="Ask Lemuel">
                    <Logo className="h-6 w-6 text-text" />
                </span>
                <button ref={expandRef} type="button" onClick={expand} aria-label="Open sidebar" aria-controls={id} aria-expanded="false" title="Open sidebar" className={iconBtn}>
                    <PanelLeftOpen className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
                <button type="button" onClick={onNew} aria-label="New chat" title="New chat" className={iconBtn}>
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gold text-on-gold">
                        <SquarePen className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                </button>
                <div className="mt-auto">
                    <Avatar size={32} />
                </div>
            </div>
        </aside>
    );
}
