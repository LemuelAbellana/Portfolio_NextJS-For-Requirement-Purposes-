import LeadershipView from '@/components/pages/LeadershipView';
import { profile } from '@/data/profile';

export const metadata = {
    title: 'Experience & Leadership',
    description: 'The full timeline of engineering and leadership roles held by Lemuel G. Abellana, Full-Stack & Mobile Developer.',
};

export default function LeadershipPage() {
    return <LeadershipView profile={profile} />;
}
