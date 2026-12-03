// Services shown on the home page (ServicesSection) and in the contact form's
// "What do you need?" dropdown. Edit freely — components read everything from here.
//
// title:    shown as a big numbered row (and used as the contact-form option).
// pitch:    one-sentence promise. outcomes: 3 concrete deliverables. stack: tech tags.
// proof:    one line of real evidence, so clients see you've done it before.

export const servicesIntro = {
    eyebrow: 'Services',
    title: 'What I can build for you',
    subtitle:
        'Bring me the problem: slow manual work, a messy spreadsheet, an app idea you can’t stop thinking about. I turn it into reliable software your team and customers actually enjoy using.',
};

export const services = [
    {
        id: 'web-systems',
        title: 'Custom Web Systems',
        pitch: 'Replace spreadsheets and paperwork with a system built around how you actually work.',
        outcomes: ['Booking, records and inventory management', 'Dashboards with role-based access', 'Installable PWAs that work on any device'],
        stack: ['Next.js', 'React', 'Laravel', 'MySQL'],
        proof: 'Built the IP Management and DOST Scholar systems for offices at UIC.',
    },
    {
        id: 'ai-chatbots',
        title: 'AI Chatbots & RAG',
        pitch: 'An assistant that answers from your own documents, with sources instead of guesses.',
        outcomes: ['Answers grounded in your files and FAQs', 'Citations and guardrails against made-up answers', 'Private, self-hosted model options'],
        stack: ['RAG', 'Ollama', 'ChromaDB', 'Laravel'],
        proof: 'Building LUSOG, a research-backed chatbot tested against 200 real-world questions.',
    },
    {
        id: 'automation',
        title: 'Workflow Automation',
        pitch: 'Let software handle the repetitive tasks that eat up your team’s day.',
        outcomes: ['Connect forms, sheets, email and CRMs', 'AI steps that sort, summarize and check', 'Retries and checkpoints so runs don’t break'],
        stack: ['n8n', 'APIs', 'Webhooks', 'LLMs'],
        proof: 'Designed an n8n pipeline that finds, verifies and explains research papers end to end.',
    },
    {
        id: 'mobile-apps',
        title: 'Mobile Apps',
        pitch: 'One app for Android and iOS, from first prototype to a store-ready release.',
        outcomes: ['Cross-platform from a single codebase', 'Clean, mobile-first user flows', 'Connected to your backend and APIs'],
        stack: ['Flutter', 'Expo', 'Firebase'],
        proof: 'Led mobile development of Ayo-ayo, an AI-powered e-waste app.',
    },
    {
        id: 'websites',
        title: 'Websites & Landing Pages',
        pitch: 'A fast, modern website that turns visitors into inquiries.',
        outcomes: ['Mobile-first and SEO-ready', 'Inquiry forms delivered to your inbox', 'Content you can update yourself'],
        stack: ['Next.js', 'Tailwind', 'Vercel'],
        proof: 'Built the TUN-AN corporate landing page with an integrated inquiry flow.',
    },
];

// "How we'll work" steps under the service index, drawn as a play on a half court.
export const processIntro = {
    eyebrow: 'The playbook',
    title: 'How we’ll work',
    note: 'Three steps from first call to launch.',
};

export const process = [
    { step: '01', title: 'Discover', text: 'We talk through your goals, users and budget. You get a clear scope and timeline before any code.' },
    { step: '02', title: 'Build', text: 'I design and build in short rounds and share progress, so you can give feedback early.' },
    { step: '03', title: 'Launch & support', text: 'Deployment, a walkthrough for your team, and help after go-live.' },
];

// Extra options in the contact form's dropdown (after the services above).
export const otherInquiries = ['Internship / job opportunity', 'Something else'];
