import { ImageResponse } from 'next/og';
import { profile } from '@/data/profile';

// Generated Open Graph card (also used by Twitter/X), so no static image file is needed.
export const alt = `${profile.name} — ${profile.title}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const GOLD = '#fdb927';
const PURPLE = '#6b3fa0';

export default function OpengraphImage() {
    return new ImageResponse(
        (
            <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a0a', color: '#f5f3ee' }}>
                {/* Gold + purple jersey trim */}
                <div style={{ display: 'flex', height: 12, background: GOLD }} />
                <div style={{ display: 'flex', height: 3 }} />
                <div style={{ display: 'flex', height: 6, background: PURPLE }} />

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 88px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', fontSize: 22, letterSpacing: 6, color: GOLD }}>
                        <div style={{ display: 'flex', width: 14, height: 14, background: GOLD, marginRight: 16 }} />
                        LGA / PORTFOLIO — DAVAO CITY, PH
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', marginTop: 28, fontSize: 132, fontWeight: 900, lineHeight: 0.92, letterSpacing: -4, textTransform: 'uppercase' }}>
                        <span>Lemuel</span>
                        <span style={{ color: GOLD }}>Abellana</span>
                    </div>
                    <div style={{ display: 'flex', marginTop: 34, fontSize: 36, fontWeight: 700, color: '#a3a3a3' }}>{profile.title}</div>
                </div>

                <div style={{ display: 'flex', height: 6, background: PURPLE }} />
                <div style={{ display: 'flex', height: 3 }} />
                <div style={{ display: 'flex', height: 12, background: GOLD }} />
            </div>
        ),
        size
    );
}
