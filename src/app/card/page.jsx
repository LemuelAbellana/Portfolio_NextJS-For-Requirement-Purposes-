import CardView from '@/components/pages/CardView';
import { profile } from '@/data/profile';

// Digital business card: opened from an NFC tap or a QR scan, so it stays out of search results.
export const metadata = {
    title: { absolute: 'Digital Card | Lemuel G. Abellana' },
    description: 'Digital business card of Lemuel G. Abellana, Full-Stack & Mobile Developer — save the contact, scan the QR or tap to open the portfolio.',
    robots: { index: false, follow: true },
};

export default function CardPage() {
    return <CardView profile={profile} />;
}
