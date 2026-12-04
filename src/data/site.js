// Site-wide settings. Edit these instead of touching components.

// Public URL used for SEO / Open Graph tags. Change after you deploy.
export const siteUrl = 'https://lemuel-abellana.vercel.app';

// CONTACT FORM DELIVERY
// While `formspreeId` is empty (default), the contact form sends through FormSubmit
// (https://formsubmit.co) to the email in src/data/profile.js. No account needed, BUT it
// needs a ONE-TIME activation: the very first submission sends an "Activate form" email
// to that inbox. Click the button in that email once (check spam too); from then on every
// message is delivered. Tip: send yourself a test message right after deploying.
//
// Optional: to use Formspree instead, create a form at https://formspree.io → "New form"
// and paste its ID (the last part of https://formspree.io/f/abcdwxyz → 'abcdwxyz').
export const formspreeId = '';

// Résumé download (served by src/app/download-cv/route.js).
export const resumeHref = '/download-cv';

// Section ids on the home page, in scroll order.
export const homeSections = ['home', 'about', 'journey', 'services', 'projects', 'experience', 'achievements', 'contact'];

// Navbar links: real routes only (home-page sections are reached by scrolling).
export const navLinks = [
    { href: '/projects', label: 'Projects' },
    { href: '/leadership', label: 'Leadership' },
    { href: '/achievements-gallery', label: 'Recognition' },
    { href: '/card', label: 'Card' },
];
