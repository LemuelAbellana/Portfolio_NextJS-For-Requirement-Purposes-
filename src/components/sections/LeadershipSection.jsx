'use client';

import SectionTitle from '@/components/ui/SectionTitle';

const entries = [
    {
        date: '2025–2026',
        role: 'Vice Mayor',
        org: 'Google Developer Groups on Campus - UIC',
        logo: '/assets/images/gdglogo.png',
        position: 'left',
        useAvatar: true,
        points: [
            'Co-lead Planning and Execution of Seminars and Workshops with the Club Lead.',
            'Prepared Activity Plans, Budget Requests, and Liquidation Documentation.',
            'Conducted GDGOC-UIC InfoSession for Membership and Program Orientation.',
            'Collaborated with partner communities including DICE to Expand Learning',
        ],
    },
    {
        date: '2023–2024',
        role: 'Club Mayor',
        org: 'Virtual Initiative for Building Engagement - UIC',
        logo: '/assets/images/vibelogo.png',
        position: 'right',
        useAvatar: false,
        points: [
            'Facilitated Student Development Seminars and Engagement Activities.',
            'Led Planning and Coordination for News/Feature Writing and Filmmaking/Video Production Sessions.',
            'Helped Strengthen Creative and Communication Skills in the Student Community.',
        ],
    },
    {
        date: '2023–2024',
        role: 'UIC-CCS Leader / Spearheader',
        org: 'NSTP-CWTS',
        logo: '/assets/images/ccslogo.png',
        position: 'left',
        useAvatar: false,
        points: [
            'Designed and Facilitated DIGISKWELA Digital Literacy and Game Development Workshops for 54 Grade 6 students.',
            'Coordinated Responsible Digital Citizenship Seminars for Student and Community Participants.',
            'Spearheaded Extension Projects with CCS and Partner Student Organizations for Outreach and School Support.',
            'Led Facilitator Teams in Planning Schedules, Safety Procedures, and Teaching Materials.',
            'Collected Participant and Teacher Feedback to Improve Future Civic Engagement Programs.',
        ],
    },
];

const viceMayorAvatar =
    'https://api.dicebear.com/9.x/adventurer/svg?seed=vice-mayor-uic&backgroundColor=ffe0b2,d1d4f9,b6e3f4&radius=16';

export default function LeadershipSection() {
    return (
        <>
            <section id="leadership" className="section-wrap relative isolate overflow-hidden">
                <div className="section-grid-zoom" aria-hidden="true"></div>

                <div className="relative z-10 mx-auto w-full max-w-6xl px-6">
                    <SectionTitle number="04" title="Leadership" subtitle="A timeline of student leadership roles focused on technical growth, organization, and community impact." />

                    <div className="space-y-8 md:space-y-10">
                        {entries.map((entry) => (
                            <article key={entry.role} className={`leader-row ${entry.position === 'right' ? 'leader-row-right' : 'leader-row-left'}`}>
                                <div className="leader-visual">
                                    {entry.useAvatar && (
                                        <div className="avatar-shell">
                                            <img src={viceMayorAvatar} alt="3D avatar for vice mayor role" loading="lazy" className="avatar-image" />
                                        </div>
                                    )}

                                    <div className="logo-shell">
                                        <img src={entry.logo} alt={`${entry.role} organization logo`} loading="lazy" className="logo-image" />
                                    </div>
                                </div>

                                <div className="leader-card">
                                    <span className="inline-flex rounded-full bg-[var(--color-warm)]/20 px-3 py-1 text-xs font-mono text-[var(--color-warm)]">{entry.date}</span>
                                    <h3 className="font-display mt-4 text-2xl">{entry.role}</h3>
                                    <p className="mt-1 text-sm text-[var(--color-muted)]">{entry.org}</p>
                                    <ul className="mt-4 space-y-2 text-sm text-[var(--color-text)]/90">
                                        {entry.points.map((point, i) => (
                                            <li key={i}>• {point}</li>
                                        ))}
                                    </ul>
                                </div>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            <style jsx>{`
    .leader-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 1rem;
        align-items: center;
    }

    .leader-visual {
        display: flex;
        align-items: center;
        gap: 0.9rem;
        justify-content: center;
    }

    .logo-shell {
        height: 5rem;
        width: 5rem;
        border-radius: 1.2rem;
        display: grid;
        place-items: center;
        border: 1px solid color-mix(in srgb, var(--color-primary) 45%, transparent);
        background: color-mix(in srgb, var(--color-surface) 90%, transparent);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
    }

    .logo-image {
        max-height: 3.35rem;
        max-width: 3.35rem;
        object-fit: contain;
    }

    .avatar-shell {
        height: 5rem;
        width: 5rem;
        border-radius: 1.2rem;
        overflow: hidden;
        border: 1px solid color-mix(in srgb, var(--color-primary) 45%, transparent);
        background: linear-gradient(145deg, rgba(18, 21, 34, 0.95), rgba(44, 30, 62, 0.88));
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.3);
    }

    .avatar-image {
        height: 100%;
        width: 100%;
        object-fit: cover;
    }

    .leader-card {
        border-radius: 1rem;
        border: 1px solid color-mix(in srgb, var(--color-primary) 35%, transparent);
        background: color-mix(in srgb, var(--color-surface) 92%, black 8%);
        padding: 1.3rem;
    }

    @media (min-width: 768px) {
        .leader-row {
            grid-template-columns: 0.9fr 1.1fr;
            gap: 1.2rem;
        }

        .leader-row-right {
            grid-template-columns: 1.1fr 0.9fr;
        }

        .leader-row-right .leader-visual {
            order: 2;
        }

        .leader-row-right .leader-card {
            order: 1;
        }

        .leader-row-left .leader-visual {
            order: 1;
        }

        .leader-row-left .leader-card {
            order: 2;
        }

        .leader-visual {
            justify-content: flex-start;
        }

        .leader-row-right .leader-visual {
            justify-content: flex-end;
        }

        .logo-shell,
        .avatar-shell {
            height: 6.5rem;
            width: 6.5rem;
        }

        .logo-image {
            max-height: 4.4rem;
            max-width: 4.4rem;
        }

        .leader-card {
            padding: 1.5rem;
        }
    }
            `}</style>
        </>
    );
}
