import Link from 'next/link';

/*
 * Light, XSS-safe formatting for chat replies (React elements only — no dangerouslySetInnerHTML):
 * paragraphs, "- " / "1. " lists, **bold**, [label](href), and bare emails / URLs / site paths as links.
 * Only http(s), mailto and same-site "/" hrefs are ever produced.
 */

const EMAIL_RE = /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/;
const URL_RE = /^https?:\/\/[^\s<>"']+$/i;
const PATH_RE = /^\/[\w\-/#?=&.]*$/;
const INLINE_RE = /(\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^)\s]+\))/g;
const linkCls = 'rounded-sm font-medium text-gold-text underline decoration-gold-text/40 underline-offset-4 transition-colors hover:decoration-gold-text';

const tidyUrl = (u) => u.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
// Route handlers / files must be real navigations, not client-side transitions.
const isDocPath = (p) => /^\/download|\.[a-z0-9]{2,4}$/i.test(p.split(/[?#]/)[0]);

function SafeLink({ href, children, onNavigate }) {
    if (EMAIL_RE.test(href.replace(/^mailto:/i, '')))
        return (
            <a href={href.startsWith('mailto:') ? href : `mailto:${href}`} className={linkCls}>
                {children}
            </a>
        );
    if (URL_RE.test(href))
        return (
            <a href={href} target="_blank" rel="noopener noreferrer" className={linkCls}>
                {children}
                <span className="sr-only"> (opens in a new tab)</span>
            </a>
        );
    if (PATH_RE.test(href) && !href.startsWith('//'))
        return isDocPath(href) ? (
            <a href={href} className={linkCls}>
                {children}
            </a>
        ) : (
            <Link href={href} onClick={onNavigate} className={linkCls}>
                {children}
            </Link>
        );
    return children; // unknown scheme (javascript:, data:, …) → plain text
}

/** Bare emails / URLs / paths inside a run of plain text. */
function autolink(text, key, onNavigate) {
    return text.split(/(\s+)/).map((token, i) => {
        const m = token.match(/^([("'“]*)(.*?)([)"'”.,!?;:]*)$/);
        const [, pre, core, post] = m || ['', '', token, ''];
        const isLink = EMAIL_RE.test(core) || URL_RE.test(core) || (core.length > 1 && PATH_RE.test(core) && !core.startsWith('//'));
        if (!isLink) return token;
        return (
            <span key={`${key}-${i}`}>
                {pre}
                <SafeLink href={core} onNavigate={onNavigate}>
                    {URL_RE.test(core) ? tidyUrl(core) : core}
                </SafeLink>
                {post}
            </span>
        );
    });
}

function inline(text, key, onNavigate) {
    return text.split(INLINE_RE).map((part, i) => {
        const k = `${key}-${i}`;
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4)
            return (
                <strong key={k} className="font-semibold text-text">
                    {autolink(part.slice(2, -2), k, onNavigate)}
                </strong>
            );
        const md = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
        if (md)
            return (
                <SafeLink key={k} href={md[2]} onNavigate={onNavigate}>
                    {md[1]}
                </SafeLink>
            );
        return <span key={k}>{autolink(part, k, onNavigate)}</span>;
    });
}

const BULLET_RE = /^\s*(?:[-*•])\s+(.*)$/;
const NUMBER_RE = /^\s*\d+[.)]\s+(.*)$/;

/** Split text into paragraphs and lists (a list may follow an intro line without a blank line). */
function segments(text) {
    const out = [];
    for (const block of String(text).replace(/\r\n?/g, '\n').trim().split(/\n{2,}/)) {
        for (const line of block.split('\n')) {
            const type = BULLET_RE.test(line) ? 'ul' : NUMBER_RE.test(line) ? 'ol' : 'p';
            const last = out[out.length - 1];
            if (last && last.type === type && !last.closed) last.lines.push(line);
            else out.push({ type, lines: [line] });
        }
        if (out.length) out[out.length - 1].closed = true;
    }
    return out;
}

export default function RichText({ text = '', onNavigate }) {
    return segments(text).map((seg, b) => {
        if (seg.type !== 'p') {
            const List = seg.type;
            const re = List === 'ul' ? BULLET_RE : NUMBER_RE;
            return (
                <List key={b} className={`my-3 space-y-1.5 pl-5 first:mt-0 last:mb-0 ${List === 'ul' ? 'list-disc marker:text-gold-text' : 'list-decimal marker:text-muted'}`}>
                    {seg.lines.map((l, i) => (
                        <li key={i} className="pl-1">
                            {inline(l.match(re)[1], `${b}-${i}`, onNavigate)}
                        </li>
                    ))}
                </List>
            );
        }
        return (
            <p key={b} className="my-3 first:mt-0 last:mb-0">
                {seg.lines.map((l, i) => (
                    <span key={i}>
                        {i > 0 && <br />}
                        {inline(l, `${b}-${i}`, onNavigate)}
                    </span>
                ))}
            </p>
        );
    });
}
