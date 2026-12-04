'use client';

import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { sound } from '@/lib/sound';

// Mute / unmute the UI sounds. Choice is remembered; several toggles stay in sync.
export default function SoundToggle({ className = '', compact = false }) {
    const [on, setOn] = useState(true);

    useEffect(() => {
        setOn(sound.isEnabled());
        const sync = (e) => setOn(e.detail);
        window.addEventListener('soundchange', sync);
        return () => window.removeEventListener('soundchange', sync);
    }, []);

    const toggle = () => {
        const next = !on;
        sound.unlock();
        sound.setEnabled(next);
        if (next) sound.toggle();
    };

    return (
        <button
            type="button"
            data-no-sound
            onClick={toggle}
            aria-pressed={on}
            aria-label={on ? 'Mute interface sounds' : 'Turn on interface sounds'}
            title={on ? 'Sound on' : 'Sound off'}
            className={`inline-flex shrink-0 items-center justify-center rounded-full ${compact ? 'h-9 w-9 hover:bg-surface' : 'h-11 w-11 border border-line hover:border-purple-bright'} transition hover:text-gold-text ${on ? 'text-text' : 'text-muted'} ${className}`}
        >
            {on ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
        </button>
    );
}
