import AchievementsGalleryView from '@/components/pages/AchievementsGalleryView';
import { profile } from '@/data/profile';

export const metadata = {
    title: 'Recognition & Achievements',
    description: 'Scholarships, cybersecurity championships, trainings and events — the recognition behind Lemuel G. Abellana’s work.',
};

export default function AchievementsGalleryPage() {
    return <AchievementsGalleryView profile={profile} />;
}
