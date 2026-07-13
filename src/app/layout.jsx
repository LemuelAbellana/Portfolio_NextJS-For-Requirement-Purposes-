import './globals.css';
import GridZoomController from '@/components/GridZoomController';

export const metadata = {
    title: 'Lemuel G. Abellana | Portfolio',
    description:
        'Portfolio of Lemuel G. Abellana — BSIT Student and Full-Stack Developer from Davao City. Projects, leadership, achievements, and resume.',
    icons: {
        icon: [
            { url: '/assets/images/logolems-favicon.png', sizes: '32x32', type: 'image/png' },
            { url: '/assets/images/logolems-favicon.png', sizes: '192x192', type: 'image/png' },
        ],
        apple: '/assets/images/logolems-favicon.png',
    },
};

export const viewport = {
    width: 'device-width',
    initialScale: 1,
};

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&family=Playfair+Display:ital,wght@0,400;0,700;1,400;1,700&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body className="antialiased">
                <GridZoomController />
                {children}
            </body>
        </html>
    );
}
