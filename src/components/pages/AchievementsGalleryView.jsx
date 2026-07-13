'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { achievements } from '@/lib/achievements';

export default function AchievementsGalleryView() {
    const [selectedAchievement, setSelectedAchievement] = useState(null);

    function openImageModal(achievement) {
        setSelectedAchievement(achievement);
    }

    function closeImageModal() {
        setSelectedAchievement(null);
    }

    function handleWindowKeydown(event) {
        if (event.key === 'Escape' && selectedAchievement) {
            closeImageModal();
        }
    }

    useEffect(() => {
        window.addEventListener('keydown', handleWindowKeydown);
        return () => window.removeEventListener('keydown', handleWindowKeydown);
    }, [selectedAchievement]);

    return (
        <>
            <main className="min-h-screen text-[var(--color-text)]">
                <section className="mx-auto w-full max-w-7xl px-6 pb-20 pt-16 md:pt-20">
                    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="text-sm font-semibold uppercase tracking-[0.32em] text-[var(--color-muted)]">Portfolio</p>
                            <h1 className="mt-3 text-3xl font-bold text-[var(--color-warm)] md:text-4xl">ACHIEVEMENTS GALLERY</h1>
                            <p className="mt-3 max-w-3xl text-sm text-[var(--color-muted)] md:text-base">
                                A Visual Collection of Scholarships, Competitions, Trainings, Organizations, and Leadership Milestones
                            </p>
                        </div>
                        <Link href="/#achievements" className="rounded-full border border-[var(--color-border)] px-5 py-2 text-sm font-semibold text-[var(--color-text)] transition hover:border-[var(--color-warm)] hover:text-[var(--color-warm)]">
                            Back to Home
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {achievements.map((achievement, index) => (
                            <article key={achievement.title} className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-white/[0.04] shadow-[0_16px_40px_rgba(0,0,0,0.18)]">
                                <button
                                    type="button"
                                    className="image-trigger-button"
                                    aria-label={`Open full image for ${achievement.title}`}
                                    onClick={() => openImageModal(achievement)}
                                >
                                    <img
                                        src={achievement.image}
                                        alt={achievement.title}
                                        className="image-trigger h-56 w-full object-cover object-center"
                                        loading="lazy"
                                    />
                                </button>
                                <div className="p-4">
                                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-warm)]">#{String(index + 1).padStart(2, '0')}</p>
                                    <h2 className="mt-2 text-base font-semibold leading-snug text-[var(--color-text)]">{achievement.title}</h2>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>

                {selectedAchievement && (
                    <div className="image-modal" role="dialog" aria-modal="true" aria-label={selectedAchievement.title} tabIndex={-1}>
                        <button type="button" className="image-modal-backdrop" aria-label="Close image preview" onClick={closeImageModal}></button>
                        <div className="image-modal-content">
                            <button type="button" className="image-modal-close" aria-label="Close image preview" onClick={closeImageModal}>
                                ×
                            </button>
                            <img src={selectedAchievement.image} alt={selectedAchievement.title} className="image-modal-full" />
                        </div>
                    </div>
                )}
            </main>

            <style jsx>{`
    .image-trigger-button {
        display: block;
        width: 100%;
        border: 0;
        padding: 0;
        background: transparent;
        text-align: left;
    }

    .image-trigger {
        cursor: zoom-in;
    }

    .image-modal {
        position: fixed;
        inset: 0;
        z-index: 90;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1rem;
    }

    .image-modal-backdrop {
        position: absolute;
        inset: 0;
        border: 0;
        background: rgba(0, 0, 0, 0.78);
        cursor: pointer;
    }

    .image-modal-content {
        position: relative;
        max-height: 94vh;
        max-width: min(95vw, 1200px);
        width: auto;
    }

    .image-modal-full {
        display: block;
        max-height: 94vh;
        max-width: 100%;
        border-radius: 0.8rem;
        object-fit: contain;
        border: 1px solid rgba(255, 255, 255, 0.24);
        box-shadow: 0 22px 70px rgba(0, 0, 0, 0.46);
    }

    .image-modal-close {
        position: absolute;
        right: 0.7rem;
        top: 0.7rem;
        height: 2.1rem;
        width: 2.1rem;
        border: 1px solid rgba(255, 255, 255, 0.35);
        border-radius: 9999px;
        color: #fff;
        background: rgba(8, 8, 16, 0.62);
        font-size: 1.3rem;
        line-height: 1;
        cursor: pointer;
    }
            `}</style>
        </>
    );
}
