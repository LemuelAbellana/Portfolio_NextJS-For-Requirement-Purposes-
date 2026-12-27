'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowLeft, ArrowUpRight, Briefcase, Check, Code2, Copy, FolderOpen, Mail, CalendarCheck, PanelLeft, RotateCcw } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Logo from '@/components/ui/Logo';
import ChatSidebar from '@/components/chat/ChatSidebar';
import Composer from '@/components/chat/Composer';
import RichText from '@/components/chat/RichText';
import { profile } from '@/data/profile';
import { navLinks } from '@/data/site';
import { localAnswer } from '@/lib/chatKnowledge';
import { useBackToClose } from '@/lib/useBackToClose';

const STORAGE_KEY = 'lga-chats';
const SIDEBAR_KEY = 'lga-chat-sidebar-collapsed';
const MAX_CHATS = 20;
const MAX_MESSAGES = 40;
const MAX_CHARS = 800;
const TIMEOUT_MS = 30000;
const firstName = profile.name.split(' ')[0];

const SUGGESTIONS = [
    { icon: Briefcase, label: 'Services', prompt: `What services does ${firstName} offer?` },
    { icon: FolderOpen, label: 'Featured projects', prompt: 'Show me his featured projects' },
    { icon: Code2, label: 'Tech stack', prompt: 'What is his tech stack? Does he work with Laravel?' },
    { icon: CalendarCheck, label: 'Availability', prompt: 'Is he available for new projects?' },
    { icon: Mail, label: 'Contact', prompt: 'How can I contact him?' },
];

// Follow-up chips after a reply: [keywords in the reply, question]. "What can he build for me?" is always offered.
const FOLLOW_UPS = [
    [/project|portfolio|case stud|\bapps?\b|shipped/i, 'Show me his featured projects'],
    [/contact|e-?mail|hire|reach|availab|quote|book a call/i, 'How can I hire him?'],
    [/stack|skill|react|next\.?js|flutter|laravel|node|tech|language|framework|database/i, 'What’s his tech stack?'],
    [/lead|experience|worked|role|team|intern/i, 'Where has he worked?'],
    [/award|achiev|hackathon|\bwon\b|champion|competition/i, 'What has he won?'],
];
const ALWAYS_FOLLOW_UP = 'What can he build for me?';
const FALLBACK_FOLLOW_UPS = ['Show me his featured projects', 'How can I hire him?'];

const FAILURE_TEXT = {
    error: 'Couldn’t reach the assistant. Check your connection and try again.',
    timeout: 'That took too long to answer.',
    stopped: 'You stopped this reply.',
};

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold';
const iconBtn = `inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-text md:h-9 md:w-9 pointer-coarse:h-11 pointer-coarse:w-11 ${focusRing}`;
const chipCls = `inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-3.5 py-1.5 text-left text-sm text-muted transition-colors hover:border-purple-bright hover:text-text disabled:opacity-50 md:min-h-9 pointer-coarse:min-h-11 ${focusRing}`;
const ease = [0.22, 1, 0.36, 1];

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const titleFrom = (text) => (text.length > 48 ? `${text.slice(0, 47).trimEnd()}…` : text);
const isDesktop = () => window.matchMedia('(min-width: 768px)').matches;

function greetingFor(hour) {
    if (hour < 5) return 'Good evening';
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
}

/** Insert or update a chat, newest first, capped in size. */
function upsert(chats, id, messages) {
    const existing = chats.find((c) => c.id === id);
    const chat = {
        id,
        title: existing?.title || titleFrom(messages.find((m) => m.role === 'user')?.content || 'New chat'),
        messages: messages.slice(-MAX_MESSAGES),
        updatedAt: Date.now(),
    };
    return [chat, ...chats.filter((c) => c.id !== id)].slice(0, MAX_CHATS);
}

function loadChats() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        if (!Array.isArray(saved)) return [];
        return saved
            .filter((c) => c && typeof c.id === 'string' && Array.isArray(c.messages))
            .map((c) => ({ ...c, title: String(c.title || 'Untitled'), messages: c.messages.filter((m) => m && typeof m.content === 'string') }))
            .slice(0, MAX_CHATS);
    } catch {
        return [];
    }
}

/** 2–3 follow-up questions picked from keywords in the reply, skipping the topic just asked about. */
function followUpsFor(reply, messages) {
    const asked = new Set(messages.filter((m) => m.role === 'user').map((m) => m.content.trim().toLowerCase()));
    const lastQuestion = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
    const picks = FOLLOW_UPS.filter(([re]) => re.test(reply) && !re.test(lastQuestion)).map(([, q]) => q);
    const fresh = [...new Set([...picks, ...FALLBACK_FOLLOW_UPS])].filter((q) => !asked.has(q.toLowerCase())).slice(0, 2);
    return asked.has(ALWAYS_FOLLOW_UP.toLowerCase()) ? fresh : [...fresh, ALWAYS_FOLLOW_UP];
}

/** Quick typewriter: reveals the text in word chunks over ≤ ~1.2s, then calls onDone. */
function useReveal(text, active, onDone) {
    const [count, setCount] = useState(active ? 0 : Infinity);
    const doneRef = useRef(onDone);
    useEffect(() => {
        doneRef.current = onDone;
    });
    useEffect(() => {
        if (!active) {
            setCount(Infinity);
            return;
        }
        const total = text.split(/(\s+)/).length;
        const step = Math.max(1, Math.ceil(total / 40)); // ≤ 40 ticks × 30ms
        let n = 0;
        setCount(0);
        const timer = setInterval(() => {
            n += step;
            if (n < total) return setCount(n);
            clearInterval(timer);
            setCount(Infinity);
            doneRef.current?.();
        }, 30);
        return () => clearInterval(timer);
    }, [text, active]);
    return count === Infinity ? text : text.split(/(\s+)/).slice(0, count).join('');
}

function CopyButton({ text }) {
    const [copied, setCopied] = useState(false);
    useEffect(() => {
        if (!copied) return;
        const t = setTimeout(() => setCopied(false), 1600);
        return () => clearTimeout(t);
    }, [copied]);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
        } catch {}
    };
    return (
        <button
            type="button"
            onClick={copy}
            aria-label={copied ? 'Copied to clipboard' : 'Copy reply'}
            className={`inline-flex h-11 items-center gap-1.5 rounded-lg px-2 text-xs text-muted transition-colors hover:bg-surface hover:text-text md:h-8 pointer-coarse:h-11 ${focusRing}`}
        >
            {copied ? <Check className="h-3.5 w-3.5 text-gold-text" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
        </button>
    );
}

function Avatar() {
    return (
        <span aria-hidden="true" className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-surface">
            <Logo className="h-4 w-4 text-text" />
        </span>
    );
}

function Message({ message, animate, reduce, reveal, latest, onRevealDone }) {
    const shown = useReveal(message.content, reveal, onRevealDone);
    const props = animate && !reduce ? { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, ease } } : {};

    if (message.role === 'user')
        return (
            <motion.div {...props} className="flex justify-end">
                <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-[1.25rem] rounded-br-md border border-line bg-surface px-4 py-2.5 text-base leading-relaxed md:text-[0.95rem] text-text">
                    <span className="sr-only">You said: </span>
                    {message.content}
                </p>
            </motion.div>
        );

    const revealing = shown !== message.content;
    return (
        <motion.div {...props} className="group flex gap-3.5">
            <Avatar />
            <div className="min-w-0 flex-1">
                <div className="break-words pt-0.5 text-base leading-7 text-text md:text-[0.95rem]">
                    <span className="sr-only">{firstName}’s assistant: </span>
                    <RichText text={shown} />
                </div>
                <div
                    className={`-ml-2 mt-1 flex h-11 items-center transition-opacity duration-200 md:h-8 pointer-coarse:h-11 ${
                        revealing ? 'invisible opacity-0' : latest ? 'opacity-100' : 'opacity-100 md:pointer-fine:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100'
                    }`}
                >
                    <CopyButton text={message.content} />
                </div>
            </div>
        </motion.div>
    );
}

function Typing() {
    return (
        <div className="flex gap-3.5">
            <Avatar />
            <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-surface px-3.5">
                <span className="sr-only">Thinking…</span>
                {[0, 160, 320].map((d) => (
                    <span
                        key={d}
                        aria-hidden="true"
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-duration:900ms] motion-reduce:animate-none"
                        style={{ animationDelay: `${d}ms` }}
                    />
                ))}
            </span>
        </div>
    );
}

export default function AskView() {
    const reduce = useReducedMotion();
    const [chats, setChats] = useState([]);
    const [activeId, setActiveId] = useState(null);
    const [restored, setRestored] = useState(false);
    const [input, setInput] = useState('');
    const [pendingId, setPendingId] = useState(null);
    const [failure, setFailure] = useState(null); // { chatId, kind: 'error' | 'timeout' | 'stopped' }
    const [revealId, setRevealId] = useState(null); // assistant message currently typing out
    const [announcement, setAnnouncement] = useState('');
    const [seen, setSeen] = useState(0); // messages already on screen when a chat was opened (not animated)
    const [collapsed, setCollapsed] = useState(false); // desktop rail
    const [drawerOpen, setDrawerOpen] = useState(false); // mobile
    const [desktop, setDesktop] = useState(false);
    const [animateSidebar, setAnimateSidebar] = useState(false); // off until restored, so a saved state doesn't animate in
    const [showJump, setShowJump] = useState(false);
    const [greeting, setGreeting] = useState('Hello');
    const rootRef = useRef(null);
    const inputRef = useRef(null);
    const scrollRef = useRef(null);
    const contentRef = useRef(null);
    const drawerRef = useRef(null);
    const toggleRef = useRef(null);
    const abortRef = useRef(null);
    const activeRef = useRef(null);
    const stickRef = useRef(true);
    const lastTopRef = useRef(0);

    const active = chats.find((c) => c.id === activeId) || null;
    const messages = active?.messages ?? [];
    const hasMessages = messages.length > 0;
    const busy = pendingId !== null;
    const thinking = pendingId !== null && pendingId === activeId;
    const shownFailure = failure && failure.chatId === activeId && !busy ? failure : null;
    const last = messages[messages.length - 1];
    const followUps = !busy && !shownFailure && !revealId && last?.role === 'assistant' ? followUpsFor(last.content, messages) : [];

    useEffect(() => {
        activeRef.current = activeId;
    }, [activeId]);

    // Restore saved conversations + sidebar state; always open on a fresh chat.
    useEffect(() => {
        setChats(loadChats());
        setRestored(true);
        setGreeting(greetingFor(new Date().getHours()));
        try {
            setCollapsed(localStorage.getItem(SIDEBAR_KEY) === '1');
        } catch {}
        const mq = window.matchMedia('(min-width: 768px)');
        const sync = () => {
            setDesktop(mq.matches);
            if (mq.matches) setDrawerOpen(false);
        };
        sync();
        mq.addEventListener('change', sync);
        let raf = requestAnimationFrame(() => (raf = requestAnimationFrame(() => setAnimateSidebar(true))));
        return () => {
            mq.removeEventListener('change', sync);
            cancelAnimationFrame(raf);
            abortRef.current?.abort('unmount');
        };
    }, []);
    useEffect(() => {
        if (!restored) return;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
        } catch {}
    }, [chats, restored]);
    useEffect(() => {
        if (!restored) return;
        try {
            localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0');
        } catch {}
    }, [collapsed, restored]);

    // Phone keyboard: dvh ignores it (always on iOS, by default on Android), which leaves the composer hidden
    // behind the keys. While it is open, fit the page to what is really visible; data-kb drops the extras.
    useEffect(() => {
        const vv = window.visualViewport;
        if (!vv) return;
        const fit = () => {
            const root = rootRef.current;
            const open = vv.scale < 1.05 && window.innerHeight - vv.height > 120; // the address bar alone is under 120px
            root.style.height = open ? `${vv.height}px` : '';
            root.toggleAttribute('data-kb', open);
            if (open) window.scrollTo(0, 0); // undo the pan iOS adds to show the field
        };
        vv.addEventListener('resize', fit);
        return () => vv.removeEventListener('resize', fit);
    }, []);

    // Follow the conversation as it grows (new messages, typewriter) unless the user scrolled up to read.
    useEffect(() => {
        const el = scrollRef.current;
        const content = contentRef.current;
        if (!el || !content) return;
        const ro = new ResizeObserver(() => {
            if (stickRef.current) el.scrollTop = el.scrollHeight;
        });
        ro.observe(content);
        ro.observe(el); // the keyboard shrinks it
        return () => ro.disconnect();
    }, [hasMessages]);

    const onScroll = () => {
        const el = scrollRef.current;
        if (!el) return;
        const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        if (nearBottom) stickRef.current = true;
        else if (el.scrollTop < lastTopRef.current - 2) stickRef.current = false; // only a scroll *up* detaches
        lastTopRef.current = el.scrollTop;
        setShowJump(!stickRef.current);
    };

    const jumpToLatest = () => {
        const el = scrollRef.current;
        stickRef.current = true;
        setShowJump(false);
        el?.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
    };

    const resetScroll = () => {
        stickRef.current = true;
        lastTopRef.current = 0;
        setShowJump(false);
    };

    useBackToClose(drawerOpen, () => setDrawerOpen(false));

    // Mobile drawer: focus into it on open, Escape closes and hands focus back to the toggle.
    useEffect(() => {
        if (!drawerOpen) return;
        drawerRef.current?.querySelector('button')?.focus();
        const onKey = (e) => {
            if (e.key !== 'Escape') return;
            setDrawerOpen(false);
            toggleRef.current?.focus();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [drawerOpen]);

    const focusComposer = () => {
        if (isDesktop()) requestAnimationFrame(() => inputRef.current?.focus());
    };

    const closeSidebar = () => {
        if (isDesktop()) setCollapsed(true);
        else {
            setDrawerOpen(false);
            toggleRef.current?.focus();
        }
    };

    const newChat = () => {
        setActiveId(null);
        setSeen(0);
        setInput('');
        setRevealId(null);
        setDrawerOpen(false);
        resetScroll();
        focusComposer();
    };

    const selectChat = (id) => {
        setActiveId(id);
        setSeen(chats.find((c) => c.id === id)?.messages.length ?? 0);
        setRevealId(null);
        setDrawerOpen(false);
        resetScroll();
        focusComposer();
    };

    const deleteChat = (id) => {
        setChats((cs) => cs.filter((c) => c.id !== id));
        if (id === activeId) newChat();
    };

    /** POST the history (contract: { messages: [{ role, content }] } → { reply }). */
    async function request(id, history) {
        const ctrl = new AbortController();
        abortRef.current = ctrl;
        const timer = setTimeout(() => ctrl.abort('timeout'), TIMEOUT_MS);
        setPendingId(id);
        setFailure(null);
        setAnnouncement('');

        let reply = '';
        let failed = null;
        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ messages: history.slice(-10).map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) })) }),
                signal: ctrl.signal,
            });
            const data = await res.json().catch(() => ({}));
            reply = typeof data.reply === 'string' ? data.reply.trim() : '';
        } catch {
            const reason = ctrl.signal.reason;
            failed = reason === 'stop' ? 'stopped' : reason === 'timeout' ? 'timeout' : 'error';
        } finally {
            clearTimeout(timer);
            if (abortRef.current === ctrl) abortRef.current = null;
        }
        if (ctrl.signal.reason === 'unmount') return;

        if (failed) {
            setFailure({ chatId: id, kind: failed });
            setAnnouncement(FAILURE_TEXT[failed]);
            setPendingId(null);
            return;
        }

        // Server answered without a reply (static host, 5xx…): answer from the same local knowledge base.
        const question = [...history].reverse().find((m) => m.role === 'user')?.content || '';
        const answer = { id: newId(), role: 'assistant', content: reply || localAnswer(question, history.slice(0, -1)) };
        setChats((cs) => {
            const chat = cs.find((c) => c.id === id);
            return chat ? upsert(cs, id, [...chat.messages, answer]) : cs; // chat deleted meanwhile
        });
        if (id === activeRef.current && !reduce) setRevealId(answer.id);
        setAnnouncement(`${firstName}’s assistant: ${answer.content}`);
        setPendingId(null);
    }

    function send(text) {
        const question = text.trim().slice(0, MAX_CHARS);
        if (!question || busy) return;
        const id = activeId ?? newId();
        const history = [...messages, { id: newId(), role: 'user', content: question }];
        if (!activeId) setSeen(0);
        setChats((cs) => upsert(cs, id, history));
        setActiveId(id);
        activeRef.current = id;
        setInput('');
        resetScroll();
        if (!activeId) focusComposer(); // the composer remounts when it docks to the bottom
        request(id, history);
    }

    const retry = () => {
        if (!shownFailure) return;
        const chat = chats.find((c) => c.id === shownFailure.chatId);
        if (chat && chat.messages[chat.messages.length - 1]?.role === 'user') {
            resetScroll();
            request(chat.id, chat.messages);
        }
    };

    const stop = () => abortRef.current?.abort('stop');

    const composer = (
        <Composer
            id="ask-input"
            value={input}
            onChange={setInput}
            onSend={send}
            onStop={stop}
            busy={busy}
            pending={thinking}
            inputRef={inputRef}
            maxLength={MAX_CHARS}
        />
    );
    const footnote = (
        <p className="mt-2.5 text-center text-xs text-muted group-data-kb/ask:hidden">
            Answers come from {firstName}’s portfolio data and can be wrong — confirm details by{' '}
            <a href={`mailto:${profile.email}`} className={`rounded-sm py-3 underline decoration-line underline-offset-4 transition-colors hover:text-text ${focusRing}`}>
                email
            </a>
            .
        </p>
    );
    const fade = (delay = 0) => (reduce ? {} : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay, ease } });
    const lastAssistantIndex = messages.findLastIndex((m) => m.role === 'assistant');

    return (
        <div ref={rootRef} className="group/ask flex h-[100dvh] flex-col overflow-hidden data-kb:[&>header]:hidden">
            <Navbar links={navLinks} />

            <main id="main-content" className="mx-auto flex min-h-0 w-full max-w-[80rem] flex-1 flex-col pt-20 group-data-kb/ask:pt-0 md:px-6 md:pb-6 [@media(max-height:500px)]:pb-0">
                <h1 className="sr-only">Ask {firstName}</h1>
                <p className="sr-only" role="status" aria-live="polite">
                    {announcement}
                </p>

                <div className="relative flex min-h-0 flex-1 overflow-hidden border-t border-line bg-bg md:rounded-2xl md:border md:shadow-card">
                    <ChatSidebar
                        id="ask-sidebar"
                        panelRef={drawerRef}
                        chats={chats}
                        activeId={activeId}
                        collapsed={collapsed}
                        drawerOpen={drawerOpen}
                        isDesktop={desktop}
                        animate={animateSidebar}
                        onNew={newChat}
                        onSelect={selectChat}
                        onDelete={deleteChat}
                        onClose={closeSidebar}
                        onExpand={() => setCollapsed(false)}
                    />

                    <div
                        aria-hidden="true"
                        onClick={() => setDrawerOpen(false)}
                        className={`fixed inset-0 z-[65] bg-scrim transition-opacity duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:hidden ${
                            drawerOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
                        }`}
                    />

                    <section aria-label="Chat" className="flex min-w-0 flex-1 flex-col">
                        <header className="flex h-14 shrink-0 items-center gap-2 px-2 md:px-4 [@media(max-height:500px)]:group-data-kb/ask:hidden">
                            <button
                                ref={toggleRef}
                                type="button"
                                onClick={() => setDrawerOpen(true)}
                                aria-label="Open sidebar"
                                aria-controls="ask-sidebar"
                                aria-expanded={drawerOpen}
                                className={`${iconBtn} md:hidden`}
                            >
                                <PanelLeft className="h-[18px] w-[18px]" aria-hidden="true" />
                            </button>
                            <p className="min-w-0 flex-1 truncate px-1 text-sm font-medium text-text">{active?.title || 'New chat'}</p>
                            <Link
                                href="/"
                                className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-line px-3.5 text-sm text-muted transition-colors hover:border-purple-bright hover:text-text md:h-9 pointer-coarse:h-11 ${focusRing}`}
                            >
                                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                Portfolio
                            </Link>
                        </header>

                        {!hasMessages ? (
                            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-6">
                                <div className="m-auto w-full max-w-[44rem] py-6 [@media(max-height:500px)]:py-2">
                                    <motion.div {...fade(0)} className="mb-8 text-center md:mb-10 [@media(max-height:500px)]:mb-5 [@media(max-height:500px)]:group-data-kb/ask:hidden">
                                        <h2 className="flex items-center justify-center gap-3 font-serif text-[2.6rem] leading-none text-text md:text-6xl">
                                            <Logo className="h-9 w-9 shrink-0 text-text md:h-12 md:w-12" />
                                            {greeting}
                                        </h2>
                                        <p className="mt-3 font-serif text-xl text-muted italic md:text-2xl">What would you like to know about {firstName}?</p>
                                    </motion.div>

                                    <motion.div {...fade(0.08)}>
                                        {composer}
                                        <ul aria-label="Suggested questions" className="mt-4 flex flex-wrap justify-center gap-2">
                                            {SUGGESTIONS.map(({ icon: Icon, label, prompt }) => (
                                                <li key={label}>
                                                    <button type="button" onClick={() => send(prompt)} disabled={busy} title={prompt} className={chipCls}>
                                                        <Icon className="h-4 w-4 text-purple-text" aria-hidden="true" />
                                                        {label}
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                        {footnote}
                                    </motion.div>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="relative flex min-h-0 flex-1 flex-col">
                                    <div ref={scrollRef} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
                                        <div
                                            ref={contentRef}
                                            role="log"
                                            aria-live="off"
                                            aria-label="Conversation"
                                            className="mx-auto flex max-w-[44rem] flex-col gap-7 py-6"
                                        >
                                            {messages.map((m, i) => (
                                                <Message
                                                    key={m.id || `m${i}`}
                                                    message={m}
                                                    animate={i >= seen}
                                                    reduce={reduce}
                                                    reveal={!!m.id && m.id === revealId}
                                                    latest={i === lastAssistantIndex}
                                                    onRevealDone={() => setRevealId(null)}
                                                />
                                            ))}
                                            {thinking && <Typing />}

                                            {shownFailure && (
                                                <div className="flex flex-wrap items-center gap-x-3 md:ml-[2.625rem] gap-y-2 rounded-xl border border-line bg-elev px-3.5 py-2.5 text-sm text-muted">
                                                    <span className="min-w-0 flex-1">{FAILURE_TEXT[shownFailure.kind]}</span>
                                                    <button
                                                        type="button"
                                                        onClick={retry}
                                                        className={`inline-flex h-11 items-center gap-1.5 rounded-full border border-line px-4 text-sm text-text transition-colors hover:border-purple-bright md:h-8 md:px-3 pointer-coarse:h-11 ${focusRing}`}
                                                    >
                                                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                                        Retry
                                                    </button>
                                                </div>
                                            )}

                                            {followUps.length > 0 && (
                                                <motion.ul
                                                    {...(reduce ? {} : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.3, ease } })}
                                                    aria-label="Suggested follow-up questions"
                                                    className="-mt-3 flex flex-wrap gap-2 md:ml-[2.625rem]"
                                                >
                                                    {followUps.map((q) => (
                                                        <li key={q}>
                                                            <button type="button" onClick={() => send(q)} className={chipCls}>
                                                                {q}
                                                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-purple-text" aria-hidden="true" />
                                                            </button>
                                                        </li>
                                                    ))}
                                                </motion.ul>
                                            )}
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={jumpToLatest}
                                        inert={!showJump}
                                        tabIndex={showJump ? 0 : -1}
                                        className={`absolute bottom-3 left-1/2 inline-flex h-11 -translate-x-1/2 items-center gap-1.5 rounded-full border border-line bg-elev px-3.5 text-sm text-text shadow-card transition-[opacity,translate] duration-300 hover:bg-surface motion-reduce:transition-none md:h-9 pointer-coarse:h-11 ${focusRing} ${
                                            showJump ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0'
                                        }`}
                                    >
                                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                                        Jump to latest
                                    </button>
                                </div>
                                <div className="shrink-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] group-data-kb/ask:pb-2 md:pb-5 [@media(max-height:500px)]:pb-2">
                                    <div className="mx-auto max-w-[44rem] [@media(max-height:500px)]:[&>p]:hidden">
                                        {composer}
                                        {footnote}
                                    </div>
                                </div>
                            </>
                        )}
                    </section>
                </div>
            </main>
        </div>
    );
}
