import Link from 'next/link';

/**
 * Button / link with the site's three styles.
 *   variant: 'primary' (gold fill) | 'outline' (hairline, gold on hover) | 'ghost' (text link with arrow room)
 *   size:    'md' (44px) | 'lg' (52px)
 * Pass `href` to render a link (internal → next/link, external/hash/download → <a>), otherwise a <button>.
 */
const base =
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-60 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0';

const variants = {
    primary: 'btn-glow bg-gold text-on-gold hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0',
    outline: 'border border-line bg-surface/40 text-text hover:border-gold-text hover:text-gold-text',
    ghost: 'text-gold-text underline-offset-4 hover:underline',
};

const sizes = {
    md: 'min-h-11 px-5 text-sm',
    lg: 'min-h-13 px-7 text-base',
};

export default function Button({ href, variant = 'primary', size = 'md', className = '', children, external, ...rest }) {
    const cls = `${base} ${variants[variant]} ${variant === 'ghost' ? 'min-h-11 px-0 text-sm' : sizes[size]} ${className}`;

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
