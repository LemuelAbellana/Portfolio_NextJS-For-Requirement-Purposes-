import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import HeroSection from '@/components/sections/HeroSection';
import AboutSection from '@/components/sections/AboutSection';
import SkillsSection from '@/components/sections/SkillsSection';
import ProjectsSection from '@/components/sections/ProjectsSection';
import AchievementsSection from '@/components/sections/AchievementsSection';
import { profile } from '@/lib/profile';

const navLinks = [
    { href: '/', label: 'Home' },
    { id: 'about', label: 'About' },
    { id: 'skills', label: 'Skills' },
    { id: 'projects', label: 'Projects' },
    { href: '/leadership', label: 'Leadership' },
    { id: 'achievements', label: 'Achievements' },
];

export default function HomePage() {
    return (
        <div className="min-h-screen text-[var(--color-text)]">
            <Navbar links={navLinks} />
            <HeroSection profile={profile} />
            <AboutSection />
            <SkillsSection />
            <ProjectsSection />
            <AchievementsSection />
            <Footer links={navLinks} profile={profile} />
        </div>
    );
}
