import LeadershipView from '@/components/pages/LeadershipView';
import { profile } from '@/lib/profile';

export const metadata = {
    title: 'Leadership | Lemuel Opeña',
};

export default function LeadershipPage() {
    return <LeadershipView profile={profile} />;
}
