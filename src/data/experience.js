// Experience timeline shown on the home page (ExperienceSection). Newest / most relevant first.
//
// kind:        'Work' or 'Leadership' — shown as a small badge on each card.
// showOnHome:  set to false to keep an entry out of the home timeline (it stays in this file).
// showOnLeadership: set to false to keep an entry off the /leadership page (numbering there stays sequential).
// points:      the home page shows the first 3.
// short:       big label used on the /leadership timeline (optional).
export const experience = [
    {
        kind: 'Work',
        date: 'Jan 2026 – Present',
        role: 'Lead Developer, Incubatee',
        short: 'TUN-AN',
        org: 'TUN-AN · Marian TBI, University of the Immaculate Conception',
        logo: null,
        points: [
            'Lead developer of TUN-AN, our startup inside the MARIAN Technology Business Incubator.',
            'Own the software design and web development, from architecture to deployment.',
        ],
    },
    {
        kind: 'Work',
        date: 'Jul 2024 – Present',
        role: 'Lead Software Engineer',
        short: 'University of the Immaculate Conception',
        org: 'University of the Immaculate Conception',
        logo: null,
        points: [
            'Lead the development team building systems now used by university offices and organizations.',
            'Delivered systems such as the ITSO IP Management System and the UIC DOST Scholar Management System.',
            'Full-stack work across Laravel, React / Next.js and MySQL.',
        ],
    },
    {
        kind: 'Work',
        date: 'Jul 2025 – Nov 2025',
        role: 'Lead Mobile App Developer',
        short: 'AYO',
        showOnLeadership: false,
        org: 'Ayo-ayo AI Green Computing · UIC',
        logo: null,
        points: ['Led mobile development of an AI-powered app for e-waste solutions, with recycle, donate and sell flows.'],
    },
    {
        kind: 'Leadership',
        date: 'Apr 2026 – Dec 2026',
        role: 'Head of System Development',
        short: 'USG',
        org: 'University Student Government · UIC',
        logo: null,
        points: [
            'Chosen to lead system development for the University Student Government.',
            'Developed Guilds, a centralized system for OSAD Club Fair and Club Requirements management.',
        ],
    },
    {
        kind: 'Leadership',
        date: 'Jul 2025 – Dec 2026',
        role: 'Vice Mayor & COO, now Chief Marketing Officer',
        org: 'Google Developer Groups on Campus - UIC',
        logo: '/assets/images/gdglogo.webp',
        short: 'GDGOC-UIC',
        points: [
            'Created programs, seminars and workshops for the 2025–2026 school year as Chief Operating Officer.',
            'Prepared activity plans, budget requests and liquidation documentation.',
            'Now Chief Marketing Officer, helping manage the club and its outreach.',
            'Ran the GDGOC-UIC InfoSession for membership and program orientation.',
            'Collaborated with partner communities including DICE, USEP-DSC, UP SPARCS and SPACE Davao.',
        ],
    },
    {
        kind: 'Leadership',
        showOnHome: false,
        date: '2023–2024',
        role: 'Club Mayor',
        org: 'Virtual Initiative for Building Engagement - UIC',
        logo: '/assets/images/vibelogo.webp',
        short: 'VIBE',
        points: [
            'Facilitated student development seminars and engagement activities.',
            'Led planning and coordination for news/feature writing and filmmaking sessions.',
            'Helped strengthen creative and communication skills in the student community.',
        ],
    },
    {
        kind: 'Leadership',
        showOnHome: false,
        date: '2023–2024',
        role: 'Project Team Lead / Spearheader',
        org: 'NSTP-CWTS · College of Computer Studies',
        logo: '/assets/images/ccslogo.webp',
        short: 'CCS',
        points: [
            'Helped 4 clubs create their community extension projects.',
            'Designed and facilitated DIGISKWELA digital literacy and game development workshops for 54 Grade 6 students.',
            'Coordinated responsible digital citizenship seminars for student and community participants.',
            'Led facilitator teams in planning schedules, safety procedures and teaching materials.',
        ],
    },
];
