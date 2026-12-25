// Sanity check for the local chatbot matcher: `node scripts/chat-selftest.mjs`
import { localAnswer, buildSystemPrompt } from '../src/lib/chatKnowledge.js';

const single = [
    'hi',
    'Who is Lemuel?',
    'What services does he offer?',
    'Can he build a mobile app for my business?',
    'How much do you charge?',
    'Is he available for an internship?',
    'How can I contact him?',
    'Can I download his CV?',
    'What is his tech stack?',
    'Does he work with Rust?',
    'Does he know Python?',
    'Tell me about clinik conect',
    'what is neurozen',
    'Show me his featured projects',
    'list all projects',
    'Any mobile projects?',
    'What is his work experience?',
    'What does he do at GDG?',
    'What awards has he won?',
    'Is he a DOST scholar?',
    'tesda',
    'What did he do for NASA Space Apps?',
    'Where does he study?',
    'Where is he based? What timezone?',
    'Does he have experience with RAG and AI?',
    'How was this site built?',
    'What is the weather in Paris?',
    'thanks!',
];
const convos = [
    ['What services does he offer?', 'the second one'],
    ['Tell me about Clinic-Connect', 'tell me more'],
    ['Tell me about the UIC Christmas Tree 2026', 'tell me more'],
    ['Show me his featured projects', 'what else'],
    ['what is the book it now project', 'what was his role in it?'],
];

let failures = 0;
const show = (q, a) => console.log(`Q: ${q}\nA: ${a}\n`);
for (const q of single) {
    const a = localAnswer(q);
    if (!a || /undefined|NaN|\[object/.test(a)) failures++, console.log('!! BAD OUTPUT');
    show(q, a);
}
for (const turns of convos) {
    const history = [];
    for (const q of turns) {
        const a = localAnswer(q, history);
        if (!a || /undefined|NaN|\[object/.test(a)) failures++, console.log('!! BAD OUTPUT');
        show(q, a);
        history.push({ role: 'user', content: q }, { role: 'assistant', content: a });
    }
    console.log('---');
}
const prompt = buildSystemPrompt();
if (/undefined/.test(prompt)) failures++, console.log('!! system prompt contains "undefined"');
console.log(`System prompt: ${prompt.length} chars. ${failures ? `${failures} FAILURE(S)` : 'All outputs well-formed.'}`);
process.exit(failures ? 1 : 0);
