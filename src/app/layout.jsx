import './globals.css';
import { Anton, Great_Vibes, Instrument_Serif, Inter, JetBrains_Mono } from 'next/font/google';
import { siteUrl } from '@/data/site';
import ScrollProgress from '@/components/ui/ScrollProgress';
import CustomCursor from '@/components/ui/CustomCursor';
import EasterEgg from '@/components/ui/EasterEgg';
import SoundFx from '@/components/ui/SoundFx';
import PageTransition from '@/components/layout/PageTransition';

// Self-hosted at build time by next/font (no layout shift, no Google Fonts request).
const anton = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton', display: 'swap' });
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
// Script face for the handwritten signature in the hero.
const signature = Great_Vibes({ subsets: ['latin'], weight: '400', variable: '--font-great-vibes', display: 'swap' });
// Editorial serif for the /ask chat greeting and headings.
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-instrument', display: 'swap', preload: false });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-jetbrains', display: 'swap' });

const description =
    'Lemuel G. Abellana — Full-Stack & Mobile Developer in Davao City. Custom web systems, mobile apps, AI chatbots and workflow automation.';

export const metadata = {
    metadataBase: new URL(siteUrl),
    title: {
        default: 'Lemuel G. Abellana | Full-Stack Developer Portfolio',
        template: '%s | Lemuel G. Abellana',
    },
    description,
    keywords: [
        'Lemuel G. Abellana',
        'Lemuel Abellana',
        'portfolio',
        'full-stack developer',
        'web developer',
        'mobile app developer',
        'AI chatbot',
        'n8n automation',
        'Davao City',
        'Philippines',
        'React',
        'Next.js',
        'Laravel',
    ],
    authors: [{ name: 'Lemuel G. Abellana', url: siteUrl }],
    creator: 'Lemuel G. Abellana',
    openGraph: {
        url: '/',
        siteName: 'Lemuel G. Abellana',
        type: 'website',
        locale: 'en_US',
        title: 'Lemuel G. Abellana | Full-Stack Developer Portfolio',
        description,
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Lemuel G. Abellana | Full-Stack Developer Portfolio',
        description,
    },
    robots: { index: true, follow: true },
};

export const viewport = {
    width: 'device-width',
    initialScale: 1,
    // Default (dark) bg. The site theme is a user choice, not the OS setting, so
    // ThemeToggle keeps this meta in sync with the active --bg at runtime.
    themeColor: '#0a0a0a',
};

// Runs before first paint: applies the saved theme (default dark) and flags
// returning visitors so the intro loader is hidden by CSS without a flash.
// (theme-color is synced after hydration by ThemeToggle to avoid a mismatch.)
const bootScript = `(function(){try{var d=document.documentElement;d.dataset.theme=localStorage.getItem('theme')==='light'?'light':'dark';if(sessionStorage.getItem('lga-intro-seen'))d.setAttribute('data-intro-seen','');}catch(e){}})();`;

export default function RootLayout({ children }) {
    return (
        // suppressHydrationWarning: bootScript mutates <html> attributes before React hydrates.
        <html lang="en" data-theme="dark" suppressHydrationWarning className={`${anton.variable} ${inter.variable} ${jetbrains.variable} ${signature.variable} ${serif.variable}`}>
            <head>
                <script dangerouslySetInnerHTML={{ __html: bootScript }} />
                <noscript>
                    <style>{'.site-loader{display:none!important}'}</style>
                </noscript>
            </head>
            <body>
                <a href="#main-content" className="skip-link">
                    Skip to content
                </a>
                <ScrollProgress />
                {children}
                <CustomCursor />
                <EasterEgg />
                <SoundFx />
                <PageTransition />
            </body>
        </html>
    );
}
