/** Small mono chip for tech stacks and labels. tone: 'default' | 'gold' | 'purple' (categories, secondary labels). `outline` drops the tinted fill. */
export default function Tag({ children, tone = 'default', outline = false, as: El = 'span', className = '' }) {
    const tones = {
        default: 'border-line text-muted',
        gold: `border-gold-text/35 text-gold-text ${outline ? '' : 'bg-gold/10'}`,
        purple: `border-purple-bright/40 text-purple-text ${outline ? '' : 'bg-purple/15'}`,
    };
    return <El className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs tracking-wide lg:text-[0.7rem] ${tones[tone] ?? tones.default} ${className}`}>{children}</El>;
}
