// "The journey": four school years at UIC, shown on the home page as a 3D fly-through (JourneySection).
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
// Year ranges follow the DOST-SEI scholarship (2023 – 2027, src/data/achievements.js) and the
// captions only repeat what src/data/experience.js and achievements.js say about those years.
const a = (file) => `/assets/images/achievements/${file}`;
const p = (file) => `/assets/images/projects/${file}`;

export const journeyIntro = {
    eyebrow: 'The journey',
    title: 'Four years at UIC',
    subtitle: 'From first-year scholar to lead developer, one school year at a time.',
};

export const journey = [
    {
        year: 1,
        label: 'Year one',
        range: '2023–24',
        caption: 'A DOST-SEI scholar, VIBE club mayor and NSTP-CWTS project lead.',
        photos: [
            // Placeholders: replace with your own year-1 photos (see the top of this file).
            { src: a('dost-sei.jpg'), alt: 'DOST-SEI Scholar 2023 – 2027' },
            { src: a('devfest2023.jpg'), alt: 'Google DevFest 2023' },
            { src: a('vibe.png'), alt: 'Event lead: video editing with Adobe Premiere Pro' },
            { src: a('ignacian.jpg'), alt: 'Ignacian Marian Leadership Training' },
            { src: a('start.jpg'), alt: 'Member of DOST-START' },
        ],
    },
    {
        year: 2,
        label: 'Year two',
        range: '2024–25',
        caption: 'Leading UIC’s development team, building systems for university offices.',
        photos: [
            // Placeholders: replace with your own year-2 photos.
            { src: a('googleio.jpg'), alt: 'Google I/O Extended Davao 2025' },
            { src: p('public-health.jpg'), alt: 'Publication materials for the UIC Public Health Research Forum 2024' },
            { src: a('durianpy.jpg'), alt: 'AI engineering training with DurianPy Davao' },
            { src: p('itsoip.png'), alt: 'IP Management System for ITSO at UIC' },
            { src: p('dost.jpg'), alt: 'UIC DOST Scholar Management System' },
        ],
    },
    {
        year: 3,
        label: 'Year three',
        range: '2025–26',
        caption: 'GDGOC-UIC officer, NASA Space Apps 2025, and a startup at Marian TBI.',
        photos: [
            // Placeholders: replace with your own year-3 photos.
            { src: a('nasa.jpeg'), alt: 'NASA Space Apps Challenge 2025' },
            { src: a('slc.jpg'), alt: 'Top 100 Scholars Leadership Camp, Region XI' },
            { src: p('ayoayo.jpg'), alt: 'Ayo-ayo AI Green Computing mobile app' },
            { src: a('onsse.jpg'), alt: 'Member of ONSSE' },
            { src: p('xmas.jpg'), alt: 'UIC Digital Christmas Tree' },
        ],
    },
    {
        year: 4,
        label: 'Year four',
        range: '2026–27',
        caption: 'Final year: leading system development for the student government.',
        photos: [
            // Placeholders: replace with your own year-4 photos.
            { src: a('RSO.jpg'), alt: 'TESDA WorldSkills regional cybersecurity champion' },
            { src: a('nast.jpg'), alt: 'NAST SCIENTEACH: Symposium for the Youth' },
            { src: a('DSO.jpg'), alt: 'TESDA WorldSkills district cybersecurity champion' },
            { src: p('valentine.jpg'), alt: 'UIC Valentine Wall' },
            { src: p('clinicconnect.jpg'), alt: 'Clinic-Connect pediatric care PWA' },
        ],
    },
];
