// "The journey": a career timeline, one chapter per year, shown on the home page (JourneySection): a 3D
// fly-through on desktop, plain chapters on phones.
//
// Every photo must show something its year's caption (or label) talks about. Check the date printed on
// certificates before placing one.
//
// ── HOW TO ADD YOUR OWN PHOTOS ────────────────────────────────────────────────────────────
//   1. Drop the images into   public/assets/images/journey/
//   2. List them in that year's `photos` below, without the "public" part. Best match first: phones show
//      the first 3, tablets 4 and desktop 5. 4–5 per year looks best.
//      src       the picture, cropped to 3:2; crop a full-page screenshot to its heading so it reads on a small card
//      label     a few words shown under the picture
//      alt       what the picture shows, for screen readers
//      tall      true for an upright picture (a phone screen); on desktop it looks best as the 4th of 5
// ──────────────────────────────────────────────────────────────────────────────────────────
//
// Captions only repeat what src/data/experience.js, projects.js and achievements.js say about each year.
const a = (file) => `/assets/images/achievements/${file}`;
const p = (file) => `/assets/images/projects/${file}`;
const j = (file) => `/assets/images/journey/${file}`;

export const journeyIntro = {
    eyebrow: 'The journey',
    title: 'From first project to lead developer',
    subtitle: 'How I went from small community projects to leading teams and building for clients.',
};

export const journey = [
    {
        year: 1,
        label: 'First projects',
        range: '2023',
        caption: 'Earned a DOST-SEI scholarship and led my first projects and community work.',
        photos: [
            { src: j('dost-sei.webp'), label: 'DOST-SEI scholarship', alt: 'Announcement of the 2023 DOST-SEI undergraduate scholarship qualifiers' },
            // Dated April 2024: the role ran through school year 2023–2024 (see experience.js).
            { src: a('vibe.webp'), label: 'VIBE club lead, 2023–24', alt: 'Certificate for leading the VIBE club’s video editing workshop' },
            { src: a('devfest2023.webp'), label: 'DevFest Davao 2023', alt: 'DevFest Davao 2023 certificate of participation' },
            { src: a('nast.webp'), label: 'NAST youth symposium', alt: 'Certificate of attendance, SCIENTEACH: Symposium for the Youth, April 2023' },
        ],
    },
    {
        year: 2,
        label: 'Leading a team',
        range: '2024',
        caption: 'Took the lead of UIC’s development team, building systems for university offices.',
        photos: [
            { src: j('itso.webp'), label: 'IP Management System', alt: 'IP Management System built for ITSO at UIC' },
            { src: j('dost.webp'), label: 'DOST Scholar System', alt: 'UIC DOST Scholar Management System' },
            { src: j('rpic.webp'), label: 'RPIC Research Management', alt: 'Front page of the RPIC research management system' },
            { src: p('public-health.webp'), label: 'Public Health Forum 2024', alt: 'Publication design for the UIC Public Health Research Forum 2024' },
        ],
    },
    {
        year: 3,
        label: 'AI and mobile',
        range: '2025',
        caption: 'Led the Ayo-ayo AI mobile app, joined NASA Space Apps and helped run a developer community.',
        photos: [
            { src: p('ayoayo.webp'), label: 'Ayo-ayo AI app', alt: 'Ayo-ayo AI Green Computing mobile app' },
            { src: j('nasa.webp'), label: 'NASA Space Apps 2025', alt: 'NASA Space Apps Challenge 2025 certificate' },
            { src: a('googleio.webp'), label: 'Google I/O Extended 2025', alt: 'Google I/O Extended Davao 2025 certificate of participation' },
            { src: p('nasaapp.webp'), label: 'Our Space Apps entry', alt: 'Weather safety app for hikers, built for the NASA Space Apps Challenge', tall: true },
            { src: p('xmas.webp'), label: 'UIC Christmas Tree 2025', alt: 'UIC Digital Christmas Tree, 2025 edition' },
        ],
    },
    {
        year: 4,
        label: 'Startup and clients',
        range: '2026',
        // \u2060 (invisible) keeps the name on one line.
        caption: 'Became lead developer of TUN-\u2060AN, my startup at Marian TBI, and built my first client website.',
        photos: [
            { src: j('daily-grind.webp'), label: 'My first client website', alt: 'Daily Grind Barbershop website' },
            { src: j('tun-an.webp'), label: 'TUN-AN, my startup', alt: 'Landing page of TUN-AN, the startup I lead development for at Marian TBI' },
            { src: a('RSO.webp'), label: 'Regional cybersecurity gold', alt: 'Gold medal certificate, cybersecurity, 2026 Regional Skills Olympics' },
            { src: j('guilds.webp'), label: 'Guilds student portal', alt: 'Guilds, the UIC student organizations portal' },
            { src: p('xmas2026.webp'), label: 'UIC Christmas Tree 2026', alt: 'UIC Christmas Tree 2026, a 3D Christmas website' },
        ],
    },
];
