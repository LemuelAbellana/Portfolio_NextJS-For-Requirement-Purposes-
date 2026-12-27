// Services shown on the home page (ServicesSection) and in the contact form's
// "What do you need?" dropdown. Edit freely — components read everything from here.
//
// icon:     lucide-react icon name (must be listed in ICONS in ServicesSection.jsx).
// title:    shown as a big numbered row (and used as the contact-form option).
// pitch:    one-sentence promise. outcomes: 3 concrete deliverables. stack: tech tags.
// proof:    one line of real evidence, so clients see you've done it before.

export const servicesIntro = {
    eyebrow: 'Services',
    title: 'What I can build for you',
    subtitle:
        'Bring me the problem: slow manual work, a messy spreadsheet, an app idea you can’t stop thinking about. I turn it into a working system that makes the day easier for your team and your customers.',
};

export const services = [
    {
        id: 'web-systems',
        icon: 'LayoutDashboard',
        title: 'Web Systems & Dashboards',
        pitch: 'Replace spreadsheets and paperwork with a system built around how you actually work.',
        outcomes: ['Booking, records and inventory management', 'Dashboards with role-based access', 'Installable PWAs that work on any device'],
        stack: ['Laravel', 'Next.js', 'React', 'MySQL', 'PWA'],
        proof: 'Built the IP Management and DOST Scholar systems for offices at the University of the Immaculate Conception.',
    },
    {
        id: 'mobile-apps',
        icon: 'Smartphone',
        title: 'Mobile Apps',
        pitch: 'One app for Android and iOS, from first prototype to a store-ready release.',
        outcomes: ['Cross-platform from a single codebase', 'Clean, mobile-first user flows', 'Connected to your backend and APIs'],
        stack: ['Flutter', 'Expo', 'Firebase'],
        proof: 'Led mobile development of Ayo-ayo, an AI-powered e-waste app, and built a NASA-data weather app for Space Apps 2025.',
    },
    {
        id: 'ai-chatbots',
        icon: 'Bot',
        title: 'AI Chatbots & RAG',
        pitch: 'An assistant that answers from your own documents, with sources instead of guesses.',
        outcomes: ['Answers grounded in your files and FAQs', 'Citations and guardrails against made-up answers', 'Private, self-hosted model options'],
        stack: ['RAG', 'Ollama', 'ChromaDB', 'Laravel'],
        proof: 'Building LUSOG, a research-backed chatbot tested against 200 real-world questions, and built the assistant on this site.',
    },
    {
        id: 'automation',
        icon: 'Workflow',
        title: 'Workflow Automation',
        pitch: 'Let software handle the repetitive tasks that eat up your team’s day.',
        outcomes: ['Connect forms, sheets, email and CRMs', 'AI steps that sort, summarize and check', 'Retries and checkpoints so runs don’t break'],
        stack: ['n8n', 'APIs', 'Webhooks', 'LLMs'],
        proof: 'Designed an n8n pipeline that finds, verifies and explains research papers end to end.',
    },
    {
        id: 'websites',
        icon: 'Globe',
        title: 'Websites & Landing Pages',
        pitch: 'A fast, modern website that turns visitors into inquiries.',
        outcomes: ['Mobile-first and SEO-ready', 'Inquiry forms delivered to your inbox', 'Interactive pages for campaigns and events'],
        stack: ['Next.js', 'Tailwind', 'Vercel'],
        proof: 'Built the landing page of my startup, TUN-AN, plus interactive Valentine and Christmas pages for the university community.',
    },
    {
        id: 'modernization',
        icon: 'Wrench',
        title: 'Modernization & Maintenance',
        pitch: 'Keep the system your organization already depends on fast, fixed and up to date.',
        outcomes: ['Bug fixes and speed-ups for existing apps', 'Move outdated tools to a maintainable stack', 'Clear docs and handover for your team'],
        stack: ['Laravel', 'Next.js', 'MySQL', 'Java'],
        proof: 'Lead the team behind systems used by university offices, and head system development for the University Student Government.',
    },
    {
        id: 'security',
        icon: 'ShieldCheck',
        title: 'Security Hardening',
        pitch: 'Security built in from day one, not patched in after something goes wrong.',
        outcomes: ['Safe logins and role-based access', 'Protection against common web attacks', 'A security check of the app you already have'],
        stack: ['Access control', 'Secure auth', 'OWASP Top 10'],
        proof: 'TESDA WorldSkills Regional Cybersecurity Champion, selected to represent the Davao Region.',
    },
    {
        id: 'design',
        icon: 'PenTool',
        title: 'UI/UX & Event Design',
        pitch: 'Screens and materials that look sharp and are easy to understand.',
        outcomes: ['Clickable prototypes to test an idea before building', 'Clean, mobile-first interfaces', 'Publication and event materials with consistent branding'],
        stack: ['UI/UX', 'Prototyping', 'Publication Design'],
        proof: 'Designed the publication materials for the university’s Public Health Research Forum 2024 and prototyped the NeuroZen wellness app.',
    },
];

// "How we'll work" steps under the service index, drawn as a play on a full court.
export const processIntro = {
    eyebrow: 'The playbook',
    title: 'How we’ll work',
};

export const process = [
    { step: '01', title: 'Discover', text: 'We talk through your goals, users and budget. You get a clear scope and timeline before any code.' },
    { step: '02', title: 'Build', text: 'I design and build in short rounds and share progress, so you can give feedback early.' },
    { step: '03', title: 'Launch & support', text: 'Deployment, a walkthrough for your team, and help after go-live.' },
];

// Extra options in the contact form's dropdown (after the services above).
export const otherInquiries = ['Internship / job opportunity', 'Something else'];
