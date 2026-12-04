import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Loader from '@/components/ui/Loader';
import HeroSection from '@/components/sections/HeroSection';
import AboutSection from '@/components/sections/AboutSection';
import ModelFlight from '@/components/sections/ModelFlight';
import JourneySection from '@/components/sections/JourneySection';
import ServicesSection from '@/components/sections/ServicesSection';
import ProjectsSection from '@/components/sections/ProjectsSection';
import ExperienceSection from '@/components/sections/ExperienceSection';
import AchievementsSection from '@/components/sections/AchievementsSection';
import ContactSection from '@/components/sections/ContactSection';
import LaptopBridge from '@/components/sections/bridges/LaptopBridge';
import TrophyBridge from '@/components/sections/bridges/TrophyBridge';
import LeadBridge from '@/components/sections/bridges/LeadBridge';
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
                    {/* Hero → About bridge + the fixed 3D logo canvas that flies between them. */}
                    <ModelFlight />
                    <AboutSection />
                    <JourneySection />
                    <ServicesSection />
                    {/* Services → Projects: the laptop flies in and the view dives into its screen. */}
                    <LaptopBridge />
                    <ProjectsSection />
                    {/* Projects → Experience: a chessboard assembles and the king moves across it. */}
                    <LeadBridge />
                    <ExperienceSection />
                    {/* Experience → Achievements: the trophy rises into a spotlight and lifts away. */}
                    <TrophyBridge />
                    <AchievementsSection />
                    <ContactSection profile={profile} />
                </main>
                <Footer links={navLinks} profile={profile} />
            </div>
        </>
    );
}
