// Hero copy. Edit here, not in HeroSection.

// Mono eyebrow above the name (shown with the pulsing green "available" dot).
export const availability = 'Available for projects — Davao City, PH';

// One-sentence value proposition for clients.
export const valueProp = 'I build web systems, mobile apps and AI automations that take busy work off your team’s plate.';

// Facts row under the hero ("label — value"). `title` = optional full text shown on hover.
// Also read by src/lib/chatKnowledge.js (by label), so keep the labels stable.
export const heroInfo = [
    { label: 'Role', value: 'Full-Stack & Mobile Developer' },
    { label: 'Currently', value: 'Lead Developer @ University of the Immaculate Conception' },
    { label: 'Works', value: 'On-site in Davao · Remote anywhere' },
    // Honest: he builds RAG chatbots and LLM automations today (see services.js), aiming for an AI Engineer role.
    { label: 'Aspiring', value: 'AI Engineer' },
];

// Trading-card-style portrait (PlayerCard) and the chat sidebar avatar (ChatSidebar).
// Stat values are computed from projects.js / achievements.js — only labels live here.
export const playerCard = {
    photo: '/assets/images/gomz-dark.webp',
    photoLight: '/assets/images/gomz-light.webp',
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
    offer: 'Web systems, mobile apps & AI automations', // line under the title on /card and the printed NFC card
};

// Static credentials line at the bottom of the hero (separated by gold ✦).
export const credentials = [
    'Lead Developer @ University of the Immaculate Conception',
    'NASA Space Apps 2025',
    'TESDA Regional Cybersecurity Champion',
    'RAG Developer',
];
