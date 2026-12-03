import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Loader from '@/components/ui/Loader';
import HeroSection from '@/components/sections/HeroSection';
import AboutSection from '@/components/sections/AboutSection';
import ServicesSection from '@/components/sections/ServicesSection';
import ProjectsSection from '@/components/sections/ProjectsSection';
import ExperienceSection from '@/components/sections/ExperienceSection';
import AchievementsSection from '@/components/sections/AchievementsSection';
import ContactSection from '@/components/sections/ContactSection';
import { profile } from '@/data/profile';
import { navLinks } from '@/data/site';

export default function HomePage() {
    return (
        <>
            <Loader />
            <div className="relative z-10 min-h-screen text-text">
                <Navbar links={navLinks} />
                <main id="main-content">
                    <HeroSection />
                    <AboutSection />
                    <ServicesSection />
                    <ProjectsSection />
                    <ExperienceSection />
                    <AchievementsSection />
                    <ContactSection profile={profile} />
                </main>
                <Footer links={navLinks} profile={profile} />
            </div>
        </>
    );
}
