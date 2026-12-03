// Site-wide settings. Edit these instead of touching components.

// Public URL used for SEO / Open Graph tags. Change after you deploy.
export const siteUrl = 'https://lemuel-abellana.vercel.app';

// Formspree form ID (create one free at https://formspree.io → "New form").
// It is the last part of the endpoint, e.g. https://formspree.io/f/abcdwxyz → 'abcdwxyz'.
// While empty, the contact form falls back to opening the visitor's mail app.
export const formspreeId = '';

// Résumé download (served by src/app/download-cv/route.js).
export const resumeHref = '/download-cv';

// Section ids on the home page, in scroll order. The navbar uses this list to
// highlight the section you're currently reading.
export const homeSections = ['home', 'about', 'services', 'projects', 'experience', 'achievements', 'contact'];

// Navbar links. `id` scrolls to a home-page section, `href` navigates to a route.
export const navLinks = [
    { href: '/', label: 'Home' },
    { id: 'about', label: 'About' },
    { id: 'services', label: 'Services' },
    { id: 'projects', label: 'Projects' },
    { id: 'experience', label: 'Experience' },
    { id: 'achievements', label: 'Achievements' },
    { id: 'contact', label: 'Contact' },
];
