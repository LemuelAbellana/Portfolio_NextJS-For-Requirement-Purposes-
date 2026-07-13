'use client';

import { useState, useRef, useMemo, useEffect } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { gsap } from '@/lib/gsap';

export default function ProjectCard({ index = 1, name = '', description = '', tags = [], role = '', features = [], outcome = '', image = null }) {
    const cardRef = useRef(null);
    const [imageVariant, setImageVariant] = useState(0);
    const [imageMissing, setImageMissing] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);
    const cardTitle = name;
    const imageCandidates = useMemo(() => {
        if (image) {
            return [image.startsWith('/') ? image : `/assets/images/projects/${image}`];
        }

        const slug = name
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .trim()
            .replace(/\s+/g, '-');

        if (!slug) return [];
        return [`/assets/images/projects/${slug}.webp`, `/assets/images/projects/${slug}.jpg`, `/assets/images/projects/${slug}.png`];
    }, [image, name]);

    const imageSrc = useMemo(() => {
        if (imageMissing || imageCandidates.length === 0) return null;
        return imageCandidates[imageVariant] ?? null;
    }, [imageMissing, imageCandidates, imageVariant]);

    const onMove = (event) => {
        if (!cardRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const rotateY = ((x / rect.width) - 0.5) * 16;
        const rotateX = ((y / rect.height) - 0.5) * -16;

        gsap.to(cardRef.current, {
            rotateX,
            rotateY,
            transformPerspective: 900,
            transformOrigin: 'center',
            duration: 0.25,
            ease: 'power2.out',
        });
    };

    const onLeave = () => {
        if (!cardRef.current) return;
        gsap.to(cardRef.current, { rotateX: 0, rotateY: 0, duration: 0.45, ease: 'power3.out' });
    };

    const onImageError = () => {
        if (imageVariant < imageCandidates.length - 1) {
            setImageVariant((v) => v + 1);
            return;
        }

        setImageMissing(true);
    };

    const openImageModal = (src) => {
        setSelectedImage(src);
    };

    const closeImageModal = () => {
        setSelectedImage(null);
    };

    const handleWindowKeydown = (event) => {
        if (event.key === 'Escape' && selectedImage) {
            closeImageModal();
        }
    };

    useEffect(() => {
        setImageVariant(0);
        setImageMissing(false);
    }, [name]);

    useEffect(() => {
        window.addEventListener('keydown', handleWindowKeydown);
        return () => window.removeEventListener('keydown', handleWindowKeydown);
    }, [selectedImage]);

    useEffect(() => {
        return () => {
            if (cardRef.current) gsap.killTweensOf(cardRef.current);
        };
    }, []);

    return (
        <>
            <article
                ref={cardRef}
                onMouseMove={onMove}
                onMouseLeave={onLeave}
                role="region"
                aria-label={`Project ${index}: ${cardTitle}`}
                className="project-card relative flex h-full flex-col rounded-2xl border border-[var(--color-primary)]/45 bg-[color-mix(in_srgb,var(--color-surface)_92%,black)] p-6 shadow-[0_12px_38px_rgba(0,0,0,0.35)]"
            >
                <span className="font-display absolute right-4 top-2 text-7xl text-white/5">{String(index).padStart(2, '0')}</span>
                <ArrowUpRight className="absolute right-4 top-4 h-5 w-5 text-[var(--color-muted)]" aria-hidden="true" />
                <h3 className="relative mb-1 min-h-[5rem] pr-8 text-center text-[clamp(1.25rem,1.5vw,1.85rem)] font-bold leading-tight text-[var(--color-warm)] md:min-h-[5.5rem]">{cardTitle}</h3>
                <p className="relative mb-2 min-h-[4.5rem] text-justify text-[clamp(0.85rem,0.95vw,1.1rem)] leading-snug text-[var(--color-muted)] md:min-h-[5rem]">{description}</p>

                <div className="relative mb-4 overflow-hidden rounded-xl border border-[var(--color-primary)]/40 bg-[var(--color-bg)]/70 aspect-[4/3]">
                    {imageSrc ? (
                        <button type="button" className="h-full w-full" onClick={() => openImageModal(imageSrc)} aria-label={`Open full image for ${cardTitle}`}>
                            <img
                                src={imageSrc}
                                alt={`${cardTitle} project preview`}
                                className="h-full w-full cursor-zoom-in object-cover transition-opacity hover:opacity-90"
                                loading="lazy"
                                onError={onImageError}
                            />
                        </button>
                    ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_20%_10%,rgba(85,37,131,0.28),transparent_52%),linear-gradient(180deg,rgba(9,9,18,0.72),rgba(8,8,15,0.92))] px-4 text-center text-sm font-semibold text-[var(--color-muted)]">
                            Image will be uploaded once the project has been found.
                        </div>
                    )}
                </div>

                <div className="relative mt-auto flex flex-wrap gap-2">
                    {tags.map((tag) => (
                        <span key={tag} className="rounded-full border border-[var(--color-primary)]/65 bg-[var(--color-primary)]/12 px-2.5 py-1 text-xs font-semibold text-[var(--color-text)]">
                            {tag}
                        </span>
                    ))}
                </div>
            </article>

            {selectedImage && (
                <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={cardTitle} tabIndex={-1}>
                    <button type="button" className="absolute inset-0 border-0 bg-black/80" aria-label="Close image preview" onClick={closeImageModal}></button>
                    <div className="relative max-h-[94vh] w-auto max-w-[95vw] md:max-w-[1200px]">
                        <button
                            type="button"
                            className="absolute right-3 top-3 h-8 w-8 rounded-full border border-white/35 bg-black/60 text-xl leading-none text-white"
                            aria-label="Close image preview"
                            onClick={closeImageModal}
                        >
                            ×
                        </button>
                        <img
                            src={selectedImage}
                            alt={cardTitle}
                            className="block max-h-[94vh] max-w-full rounded-xl border border-white/25 object-contain shadow-[0_22px_70px_rgba(0,0,0,0.46)]"
                        />
                    </div>
                </div>
            )}
        </>
    );
}
