/**
 * LA monogram (Lemuel Abellana), redrawn from the original logolems.webp: a slanted purple L and A
 * with a gold growth arrow climbing through the A. One slant and stroke weight throughout.
 * Letters = `ink` (default var(--purple-bright), tuned per theme), arrow = `accent` (default var(--gold)).
 * Geometry source: /home/claude/logo-v3/build.py. Pass `title` when the logo stands alone.
 * The two path strings are exported (absolute M/L/Z only) so the 3D model can extrude the same geometry.
 */
export const LOGO_INK_D = 'M50.46 35.99L45.82 40.13L51.49 51.48L58.23 51.49ZM38.72 12.51L32.64 12.52L17.81 42.18L24.55 42.17L35.68 19.89L41.49 31.47L46.15 27.35ZM28.03 12.51L21.30 12.52L1.81 51.49L17.20 51.48L20.26 45.36L11.60 45.34Z';
export const LOGO_ACCENT_D = 'M62.19 19.31L49.11 21.95L51.67 24.82L39.61 35.55L33.32 29.26L22.20 51.49L28.64 51.49L34.89 38.99L39.40 43.45L55.50 29.12L58.05 31.99Z';

export default function Logo({ className = 'h-8 w-8', title, accent = 'var(--gold)', ink = 'var(--purple-bright)', ...rest }) {
    return (
        <svg
            viewBox="0 0 64 64"
            className={className}
            role={title ? 'img' : undefined}
            aria-label={title || undefined}
            aria-hidden={title ? undefined : true}
            focusable="false"
            {...rest}
        >
            {title && <title>{title}</title>}
            <path fill={ink} d={LOGO_INK_D} />
            <path fill={accent} d={LOGO_ACCENT_D} />
        </svg>
    );
}
