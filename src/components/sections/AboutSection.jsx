'use client';

import { useState, useEffect, useRef } from 'react';
import { revealOnScroll } from '@/lib/gsap';

export default function AboutSection() {
    const sectionRef = useRef(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const autoSlideRef = useRef(null);
    const triggerRef = useRef(null);
    const [profileImageSrc, setProfileImageSrc] = useState('/assets/images/gomz.jpg');
    const [showProfileImage, setShowProfileImage] = useState(true);

    const courses = [
        'Database Management',
        'Software Engineering',
        'Web Development',
        'Mobile Development',
        'Systems Analysis & Design',
        'Cloud Computing Fundamentals',
        'AI System Integration',
        'Project Management',
        'Organizational Leadership',
    ];

    const keyAchievements = [
        'DOST-SEI Scholar (2023-2027)',
        'Top 100 Scholars Leadership Camp Region XI',
        'NASA Space Apps Challenge 2025 Participant',
        'DurianPy AI Engineering 2025 Participant',
        'Ignacian Marian Leadership Training Participant',
        'Vice Mayor, GDG on Campus - UIC (2025-2026)',
    ];

    const slides = [
        {
            label: 'Background',
            lead: 'Profile Overview',
            content:
                'I am a Bachelor of Science in Information Technology student at the University of the Immaculate Conception, based in Davao City. My academic journey is centered on developing strong technical foundations while applying my knowledge to real-world projects that address practical needs in education, research, and community development. I am passionate about building solutions that are reliable, user-centered, and impactful, using technology as a tool to create meaningful change.\n\nMy work combines full-stack development, progressive web applications, and AI-assisted systems, allowing me to design and implement modern, scalable, and efficient digital solutions. Alongside my technical growth, I actively cultivate leadership and collaboration skills through my involvement in organizations such as GDG on Campus, the UIC-VIBE Club, and NSTP-CWTS community initiatives. These experiences have strengthened my ability to work with diverse teams, manage responsibilities, and contribute to projects that serve both academic and community-driven goals.\n\nThrough continuous learning, hands-on development, and community engagement, I strive to grow into a well-rounded IT professional who can contribute to innovative systems and support the advancement of technology within local and national communities.',
        },
        {
            label: 'Education',
            lead: 'Academic Foundation',
            content:
                'I am pursuing BS Information Technology at the University of the Immaculate Conception. My coursework and project-based training cover software engineering, systems analysis and design, cloud fundamentals, mobile and web development, AI system integration, project management, and organizational leadership.',
            list: courses,
        },
        {
            label: 'Mission & Vision',
            lead: 'Direction',
            mission:
                'My mission is to build reliable, secure, and user-focused digital solutions that support education, health, research, and community initiatives. I strive to develop systems that are practical, accessible, and meaningful, ensuring that technology creates real value for individuals and organizations. Through continuous learning, collaboration, and responsible development practices, I aim to contribute to solutions that improve efficiency, promote knowledge, and empower communities.',
            vision:
                'My vision is to grow into a highly competent and ethical software engineer who contributes to scalable systems and responsible AI applications in the Philippines. I aspire to be part of initiatives that drive innovation, strengthen digital transformation, and support the development of technology that benefits society. Ultimately, I seek to make a lasting impact by building solutions that are not only technically sound but also socially responsible and sustainable for future generations.',
        },
        {
            label: 'Goals',
            lead: 'Roadmap',
            shortTermGoal:
                'My short-term goals are to successfully complete my degree, continue producing high-quality portfolio projects that demonstrate my technical and problem-solving abilities, and secure an internship or junior developer role where I can gain practical industry experience. I aim to strengthen my foundation in software development, collaborate effectively with teams, and continuously refine my skills through hands-on projects, technical training, and real-world application of modern technologies.',
            longTermGoal:
                'My long-term goals are to deliver impactful and scalable products that address real-world challenges, strengthen my leadership within technology communities, and contribute to initiatives that promote innovation and knowledge sharing. I aspire to mentor aspiring developers, support the growth of future technology professionals, and play an active role in building solutions that create meaningful value for organizations and communities. Ultimately, I seek to establish myself as a competent and responsible IT professional who continuously learns, leads, and contributes to the advancement of the technology sector.',
        },
        {
            label: 'Motivation',
            lead: 'What Drives Me',
            content:
                'I am motivated by projects with measurable social value. Whether through academic systems, student organization initiatives, or civic outreach, I stay focused on building maintainable solutions that improve processes and help real users.',
            list: keyAchievements,
        },
    ];

    const activeSlide = slides[activeIndex];

    const goTo = (index) => {
        setActiveIndex(index);
    };

    const nextSlide = () => {
        setActiveIndex((prev) => (prev + 1) % slides.length);
    };

    const prevSlide = () => {
        setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
    };

    const startAutoSlide = () => {
        if (autoSlideRef.current) clearInterval(autoSlideRef.current);
        autoSlideRef.current = setInterval(() => {
            nextSlide();
        }, 3000);
    };

    const stopAutoSlide = () => {
        if (autoSlideRef.current) {
            clearInterval(autoSlideRef.current);
            autoSlideRef.current = null;
        }
    };

    const handleProfileImageError = () => {
        if (profileImageSrc !== '/build/assets/images/gomz.jpg') {
            setProfileImageSrc('/build/assets/images/gomz.jpg');
            return;
        }

        setShowProfileImage(false);
    };

    useEffect(() => {
        const section = sectionRef.current;
        if (!section) return;
        triggerRef.current = revealOnScroll(section, section.querySelectorAll('[data-about-item]'));
        startAutoSlide();

        return () => {
            if (triggerRef.current) triggerRef.current.kill();
            stopAutoSlide();
        };
    }, []);

    return (
        <>
            <section id="about" className="section-wrap relative isolate overflow-hidden pt-10 md:pt-14" ref={sectionRef}>
                <div className="section-grid-zoom" aria-hidden="true"></div>

                <div className="relative z-10 mx-auto w-full max-w-6xl px-6">
                    <div className="mx-auto max-w-3xl text-center" data-about-item>
                        <p className="inline-flex rounded-full bg-[var(--color-primary)]/14 px-4 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-[var(--color-muted)]">
                            About Me
                        </p>
                        <h2 className="mt-4 text-3xl font-bold tracking-tight text-[var(--color-text)] md:text-5xl">PERSONAL AND PROFESSIONAL SNAPSHOT</h2>
                        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[var(--color-muted)] md:text-base">
                            Explore My Background, Education, Goals, and Motivation through a Guided Profile Carousel
                        </p>
                    </div>

                    <div className="mt-10" data-about-item>
                        <div className="relative isolate overflow-hidden rounded-[2rem] border border-[var(--color-primary)]/25 bg-[color-mix(in_srgb,var(--color-surface)_92%,black)] shadow-[0_24px_60px_rgba(0,0,0,0.25)]" role="region" aria-label="About section carousel" onMouseEnter={stopAutoSlide} onMouseLeave={startAutoSlide}>
                            <div className="relative z-10 grid h-[560px] gap-0 md:h-[620px] lg:h-[560px] lg:grid-cols-[0.95fr_1.35fr]">
                                <div className="min-h-[240px] border-b border-[var(--color-primary)]/20 bg-[var(--color-primary)]/8 md:min-h-[300px] lg:h-full lg:min-h-0 lg:border-b-0 lg:border-r">
                                    {showProfileImage ? (
                                        <img
                                            src={profileImageSrc}
                                            alt="Lemuel profile"
                                            className="h-full w-full object-cover"
                                            onError={handleProfileImageError}
                                        />
                                    ) : (
                                        <div className="flex h-full items-center justify-center p-6 text-center text-sm text-[var(--color-muted)]">
                                            Add gomz.jpg to public/assets/images to display your profile photo.
                                        </div>
                                    )}
                                </div>

                                <div className="flex min-h-0 flex-col p-7 md:p-10 lg:h-full">
                                    <div className="about-scroll flex-1 overflow-y-auto pr-2 min-h-0">
                                        <div key={activeIndex} className="about-fade min-h-[160px] md:min-h-[230px]">
                                            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--color-muted)]">{activeSlide.lead}</p>
                                            <h3 className="mt-3 text-3xl font-extrabold text-[var(--color-warm)] md:text-5xl">{activeSlide.label}</h3>

                                            {(activeSlide.mission || activeSlide.vision || activeSlide.shortTermGoal || activeSlide.longTermGoal) ? (
                                                <>
                                                    {activeSlide.mission && (
                                                        <div className="mt-4">
                                                            <p className="text-sm font-bold text-[var(--color-warm)]">Mission</p>
                                                            <p className="mt-1 max-w-2xl text-justify text-base leading-relaxed text-[var(--color-muted)]">{activeSlide.mission}</p>
                                                        </div>
                                                    )}

                                                    {activeSlide.vision && (
                                                        <div className="mt-4">
                                                            <p className="text-sm font-bold text-[var(--color-warm)]">Vision</p>
                                                            <p className="mt-1 max-w-2xl text-justify text-base leading-relaxed text-[var(--color-muted)]">{activeSlide.vision}</p>
                                                        </div>
                                                    )}

                                                    {activeSlide.shortTermGoal && (
                                                        <div className="mt-4">
                                                            <p className="text-sm font-bold text-[var(--color-warm)]">Short-Term Goal</p>
                                                            <p className="mt-1 max-w-2xl text-justify text-base leading-relaxed text-[var(--color-muted)]">{activeSlide.shortTermGoal}</p>
                                                        </div>
                                                    )}

                                                    {activeSlide.longTermGoal && (
                                                        <div className="mt-4">
                                                            <p className="text-sm font-bold text-[var(--color-warm)]">Long-Term Goal</p>
                                                            <p className="mt-1 max-w-2xl text-justify text-base leading-relaxed text-[var(--color-muted)]">{activeSlide.longTermGoal}</p>
                                                        </div>
                                                    )}
                                                </>
                                            ) : (
                                                <p className="mt-4 max-w-2xl whitespace-pre-line text-justify text-base leading-relaxed text-[var(--color-muted)]">
                                                    {activeSlide.content}
                                                </p>
                                            )}

                                            {activeSlide.list && (
                                                <div className="mt-6">
                                                    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-muted)]">Highlights</p>
                                                    <ul className="grid gap-2 text-sm text-[var(--color-text)]/92 md:grid-cols-2">
                                                        {activeSlide.list.map((item) => (
                                                            <li key={item} className="flex min-h-[44px] items-center rounded-lg border border-[var(--color-primary)]/24 bg-[var(--color-bg)]/30 px-3 py-2">{item}</li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="relative z-10 flex items-center justify-center gap-4 border-t border-[var(--color-primary)]/20 bg-[var(--color-bg)]/18 px-6 py-5">
                                <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-warm)]/65 text-lg text-[var(--color-warm)] transition hover:bg-[var(--color-warm)]/12" onClick={prevSlide} aria-label="Previous slide">
                                    &#8249;
                                </button>

                                <div className="flex items-center gap-2">
                                    {slides.map((_, i) => (
                                        <button
                                            key={i}
                                            type="button"
                                            className={`h-2.5 rounded-full transition ${activeIndex === i ? 'w-6 bg-[var(--color-warm)]' : 'w-2.5 bg-[var(--color-warm)]/35 hover:bg-[var(--color-warm)]/55'}`}
                                            onClick={() => goTo(i)}
                                            aria-label={`Go to slide ${i + 1}`}
                                        ></button>
                                    ))}
                                </div>

                                <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-warm)]/65 text-lg text-[var(--color-warm)] transition hover:bg-[var(--color-warm)]/12" onClick={nextSlide} aria-label="Next slide">
                                    &#8250;
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <style jsx>{`
                .about-scroll {
                    scrollbar-width: thin;
                    scrollbar-color: color-mix(in srgb, var(--color-warm) 85%, transparent) transparent;
                }

                .about-scroll::-webkit-scrollbar {
                    width: 10px;
                }

                .about-scroll::-webkit-scrollbar-track {
                    background: transparent;
                }

                .about-scroll::-webkit-scrollbar-thumb {
                    background: color-mix(in srgb, var(--color-warm) 80%, transparent);
                    border-radius: 999px;
                    border: 2px solid transparent;
                    background-clip: content-box;
                }

                .about-scroll::-webkit-scrollbar-thumb:hover {
                    background: color-mix(in srgb, var(--color-warm) 100%, transparent);
                    background-clip: content-box;
                }

                .about-fade {
                    animation: aboutFadeIn 260ms ease both;
                }

                @keyframes aboutFadeIn {
                    from {
                        opacity: 0;
                    }
                    to {
                        opacity: 1;
                    }
                }
            `}</style>
        </>
    );
}
