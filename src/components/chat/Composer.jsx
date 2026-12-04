'use client';

import { useLayoutEffect } from 'react';
import { ArrowUp, Square } from 'lucide-react';

const MAX_ROWS = 8;

/**
 * One rounded card: auto-growing textarea (1–8 rows) and, inside the same card, a bottom row with the
 * keyboard hint and a round send button that turns into Stop while a reply is pending.
 */
export default function Composer({ id, value, onChange, onSend, onStop, busy, pending, inputRef, maxLength }) {
    // Grow with the content (reset first so it can also shrink); scroll past 8 rows.
    useLayoutEffect(() => {
        const el = inputRef.current;
        if (!el) return;
        const cs = getComputedStyle(el);
        const line = parseFloat(cs.lineHeight) || 26;
        const max = line * MAX_ROWS + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, max)}px`;
        el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden';
    }, [value, inputRef]);

    const hasText = value.trim().length > 0;
    const canSend = hasText && !busy;

    const submit = (e) => {
        e.preventDefault();
        if (pending) onStop?.();
        else if (canSend) onSend(value);
    };

    const onKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            if (canSend) onSend(value);
        }
    };

    return (
        <form
            onSubmit={submit}
            onClick={(e) => {
                // Clicking the card's padding focuses the textarea, like one big input.
                if (e.target === e.currentTarget) inputRef.current?.focus();
            }}
            className="cursor-text rounded-[1.5rem] border border-line bg-elev px-4 pt-3 pb-2.5 transition-[border-color,box-shadow] duration-200 focus-within:border-text/25 focus-within:shadow-card"
        >
            <label htmlFor={id} className="sr-only">
                Ask a question about Lemuel
            </label>
            <textarea
                id={id}
                ref={inputRef}
                rows={1}
                value={value}
                maxLength={maxLength}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Ask anything about Lemuel…"
                aria-describedby={`${id}-hint`}
                // Inline so the global textarea:focus-visible ring can't draw a second outline; the card shows focus.
                style={{ outline: 'none', boxShadow: 'none' }}
                className="block w-full resize-none border-0 bg-transparent py-1 text-base leading-relaxed text-text ring-0 outline-none placeholder:text-muted"
            />
            <div className="mt-1.5 flex items-center gap-3">
                <p id={`${id}-hint`} className="hidden min-w-0 flex-1 truncate text-xs text-muted md:block">
                    <kbd className="font-sans">Enter</kbd> to send · <kbd className="font-sans">Shift</kbd> + <kbd className="font-sans">Enter</kbd> for a new line
                </p>
                {pending ? (
                    <button
                        type="submit"
                        aria-label="Stop generating"
                        title="Stop"
                        className="ml-auto inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-text text-bg transition-opacity hover:opacity-85"
                    >
                        <Square className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
                    </button>
                ) : (
                    <button
                        type="submit"
                        disabled={!canSend}
                        aria-label="Send message"
                        title="Send"
                        className={`ml-auto inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-[background-color,color,filter] duration-200 disabled:cursor-not-allowed ${
                            canSend ? 'bg-gold text-on-gold hover:brightness-105' : 'bg-surface text-muted'
                        }`}
                    >
                        <ArrowUp className="h-[18px] w-[18px]" strokeWidth={2.25} aria-hidden="true" />
                    </button>
                )}
            </div>
        </form>
    );
}
