import { buildSystemPrompt, localAnswer } from '@/lib/chatKnowledge';

// Site chatbot. With ANTHROPIC_API_KEY set it asks Claude (grounded in src/data via the
// system prompt); without a key, or on any error/timeout, it answers from the local matcher
// (which also gets the earlier turns, for follow-ups like "tell me more" / "the second one").
// Contract (used by src/components/pages/AskView.jsx):
//   POST { messages: [{ role: 'user' | 'assistant', content }] } → { reply, source: 'ai' | 'local' }
export const runtime = 'nodejs';

const MAX_HISTORY = 10;
const MAX_CHARS = 800;
const MAX_BYTES = 2048;

// Simple in-memory rate limit: 20 requests per 5 minutes per IP (per server instance).
const WINDOW_MS = 5 * 60 * 1000;
const LIMIT = 20;
const hits = new Map();

function rateLimited(ip) {
    const now = Date.now();
    const entry = hits.get(ip);
    if (!entry || now - entry.start > WINDOW_MS) {
        hits.set(ip, { start: now, count: 1 });
        if (hits.size > 5000) for (const [k, v] of hits) if (now - v.start > WINDOW_MS) hits.delete(k);
        return false;
    }
    entry.count += 1;
    return entry.count > LIMIT;
}

async function askClaude(messages) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            signal: controller.signal,
            headers: {
                'content-type': 'application/json',
                'x-api-key': process.env.ANTHROPIC_API_KEY,
                'anthropic-version': '2023-06-01',
            },
            body: JSON.stringify({
                model: process.env.CHAT_MODEL || 'claude-haiku-5-5',
                max_tokens: 500,
                // The prompt is long and identical on every request, so let the API cache it.
                system: [{ type: 'text', text: buildSystemPrompt(), cache_control: { type: 'ephemeral' } }],
                messages,
            }),
        });
        if (!res.ok) throw new Error(`Anthropic API ${res.status}`);
        const data = await res.json();
        const reply = (data.content || [])
            .filter((b) => b.type === 'text')
            .map((b) => b.text)
            .join('')
            .trim();
        if (!reply) throw new Error('Empty reply');
        return reply;
    } finally {
        clearTimeout(timer);
    }
}

export async function POST(request) {
    const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || request.headers.get('x-real-ip') || 'local';
    if (rateLimited(ip)) {
        return Response.json({ reply: 'You’re sending messages quickly — please wait a few minutes, or use the contact form.', source: 'local' }, { status: 429 });
    }

    let body;
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const raw = Array.isArray(body?.messages) ? body.messages : [];
    if (raw.some((m) => typeof m?.content !== 'string' || new TextEncoder().encode(m.content).length > MAX_BYTES)) {
        return Response.json({ error: 'Message too long' }, { status: 400 });
    }

    let messages = raw
        .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content.trim())
        .slice(-MAX_HISTORY)
        .map((m) => ({ role: m.role, content: m.content.trim().slice(0, MAX_CHARS) }));
    // The Messages API expects the conversation to start with a user turn.
    while (messages.length && messages[0].role !== 'user') messages = messages.slice(1);

    const lastIdx = messages.map((m) => m.role).lastIndexOf('user');
    if (lastIdx < 0) return Response.json({ error: 'No question' }, { status: 400 });
    const lastUser = messages[lastIdx];

    if (process.env.ANTHROPIC_API_KEY) {
        try {
            return Response.json({ reply: await askClaude(messages.slice(0, lastIdx + 1)), source: 'ai' });
        } catch (err) {
            console.warn('[chat] AI unavailable, using local answers:', err.message);
        }
    }
    return Response.json({ reply: localAnswer(lastUser.content, messages.slice(0, lastIdx)), source: 'local' });
}
