import Link from 'next/link';

/**
 * Button / link with the site's three styles.
 *   variant: 'primary' (gold fill, THE action colour)
 *            | 'purple' (Lakers purple fill, secondary emphasis)
 *            | 'outline' (hairline; purple edge, gold text on hover)
 *            | 'ghost' (gold text link, purple underline on hover)
 *   size:    'md' (44px) | 'lg' (52px)
 * Pass `href` to render a link (internal → next/link, external/hash/download → <a>), otherwise a <button>.
 */
const base =
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-60 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0';

const variants = {
    primary: 'btn-glow bg-gold text-on-gold hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0',
    purple: 'glow-purple bg-purple text-on-purple hover:text-gold hover:-translate-y-0.5 active:translate-y-0',
    outline: 'border border-line bg-surface/40 text-text hover:border-purple-bright hover:bg-surface hover:text-gold-text',
    ghost: 'text-gold-text decoration-purple-bright decoration-2 underline-offset-[6px] hover:underline',
};

const sizes = {
    md: 'min-h-11 px-5 text-sm',
    lg: 'min-h-13 px-7 text-base',
};

export default function Button({ href, variant = 'primary', size = 'md', className = '', children, external, ...rest }) {
    const cls = `${base} ${variants[variant] ?? variants.primary} ${variant === 'ghost' ? 'min-h-11 px-0 text-sm' : sizes[size]} ${className}`;

    if (href) {
        const isPlainAnchor = external || href.startsWith('http') || href.startsWith('#') || href.startsWith('mailto:') || rest.download !== undefined;
        if (isPlainAnchor) {
            return (
                <a href={href} className={cls} {...(external || href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
                    {children}
                </a>
            );
        }
        return (
            <Link href={href} className={cls} {...rest}>
                {children}
            </Link>
        );
    }

    return (
        <button type="button" className={cls} {...rest}>
            {children}
        </button>
    );
}
