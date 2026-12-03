// Hero copy. Edit here, not in HeroSection.

// Mono eyebrow above the name (shown with the pulsing green "available" dot).
export const availability = 'Available for projects — Davao City, PH';

// One-sentence value proposition for clients.
export const valueProp = 'I build web systems, mobile apps and AI automations that take busy work off your team’s plate.';

// "Label — value" pairs shown under the CTAs.
export const heroInfo = [
    { label: 'Role', value: 'Full-Stack & Mobile Developer' },
    { label: 'Currently', value: 'Lead Software Engineer @ UIC' },
    { label: 'Works', value: 'On-site in Davao · Remote anywhere' },
];

// Trading-card-style portrait on the right of the hero (PlayerCard).
// Stat values are computed from projects.js / achievements.js — only labels live here.
export const playerCard = {
    photo: '/assets/images/gomz.jpg',
    photoAlt: 'Portrait of Lemuel G. Abellana',
    initials: 'LA', // fallback when the photo can't load
    nickname: 'Gomz',
    fullName: 'Lemuel G. Abellana',
    position: 'Full-Stack · Mobile',
    timeZone: 'Asia/Manila',
    timeLabel: 'Davao',
    stats: {
        projects: 'Projects',
        achievements: 'Achievements',
        base: 'Based in',
    },
    baseValue: 'Davao, PH',
};

// Static credibility strip at the bottom of the hero (separated by ✦).
export const credibility = [
    'Lead Developer @ MARIAN TBI',
    'DOST-SEI Scholar',
    'NASA Space Apps 2025',
    'GDG on Campus UIC',
    'TESDA Regional Cybersecurity Champion',
];
