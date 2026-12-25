// "The journey": a career timeline, one chapter per year, shown on the home page as a 3D fly-through (JourneySection).
//
// ── HOW TO ADD YOUR OWN PHOTOS ────────────────────────────────────────────────────────────
//   1. Drop the images into   public/assets/images/journey/year-1/   (and year-2/, year-3/, year-4/)
//      e.g. public/assets/images/journey/year-1/orientation.jpg
//   2. List them in that year's `photos` below, without the "public" part:
//      { src: '/assets/images/journey/year-1/orientation.jpg', alt: 'First-year orientation at UIC' }
//   3. Delete the placeholder entries of that year. 4–6 photos per year looks best
//      (phones show the first 3 of each year). Any size or aspect ratio works: cards crop to fill.
// ──────────────────────────────────────────────────────────────────────────────────────────
//
// Until then every year uses PLACEHOLDER photos that already exist in the site (achievements and
// projects), placed by the year their data states where it states one (DOST-SEI 2023, DevFest 2023,
// the 2024 Public Health Research Forum, Google I/O Extended 2025, NASA Space Apps 2025, the 2025
// Christmas tree). Undated ones only fill space and say nothing about when they happened.
//
// Captions only repeat what src/data/experience.js, projects.js and achievements.js say about each year.
const a = (file) => `/assets/images/achievements/${file}`;
const p = (file) => `/assets/images/projects/${file}`;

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
            // Placeholders: replace with your own year-1 photos (see the top of this file).
            { src: a('dost-sei.webp'), alt: 'DOST-SEI Scholarship' },
            { src: a('devfest2023.webp'), alt: 'Google DevFest 2023' },
            { src: a('vibe.webp'), alt: 'Event lead: video editing with Adobe Premiere Pro' },
            { src: a('ignacian.webp'), alt: 'Ignacian Marian Leadership Training' },
            { src: a('start.webp'), alt: 'Member of DOST-START' },
        ],
    },
    {
        year: 2,
        label: 'Leading a team',
        range: '2024',
        caption: 'Took the lead of UIC’s development team, building systems for university offices.',
        photos: [
            // Placeholders: replace with your own year-2 photos.
            { src: a('slc.webp'), alt: 'Top 100 Scholars Leadership Camp, Region XI' },
            { src: p('public-health.webp'), alt: 'Publication materials for the UIC Public Health Research Forum 2024' },
            { src: a('durianpy.webp'), alt: 'AI engineering training with DurianPy Davao' },
            { src: p('itsoip.webp'), alt: 'IP Management System for ITSO at UIC' },
            { src: p('dost.webp'), alt: 'UIC DOST Scholar Management System' },
        ],
    },
    {
        year: 3,
        label: 'AI and mobile',
        range: '2025',
        caption: 'Led the Ayo-ayo AI mobile app, joined NASA Space Apps and helped run a developer community.',
        photos: [
            // Placeholders: replace with your own year-3 photos.
            { src: a('nasa.webp'), alt: 'NASA Space Apps Challenge 2025' },
            { src: a('googleio.webp'), alt: 'Google I/O Extended Davao 2025' },
            { src: p('ayoayo.webp'), alt: 'Ayo-ayo AI Green Computing mobile app' },
            { src: a('onsse.webp'), alt: 'Member of ONSSE' },
            { src: p('xmas.webp'), alt: 'UIC Digital Christmas Tree' },
        ],
    },
    {
        year: 4,
        label: 'Startup and clients',
        range: '2026',
        caption: 'Became lead developer of a startup at Marian TBI and built my first client website.',
        photos: [
            // Placeholders: replace with your own year-4 photos.
            { src: p('daily-grind.webp'), alt: 'Daily Grind Barbershop client website' },
            { src: p('guilds.webp'), alt: 'Guilds student organizations portal' },
            { src: p('xmas2026.webp'), alt: 'UIC Christmas Tree 2026' },
            { src: a('RSO.webp'), alt: 'TESDA WorldSkills regional cybersecurity champion' },
            { src: p('valentine.webp'), alt: 'UIC Valentine Wall' },
        ],
    },
];
