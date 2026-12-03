/** Small mono chip for tech stacks and labels. tone: 'default' | 'gold' */
export default function Tag({ children, tone = 'default', as: El = 'span', className = '' }) {
    const tones = {
        default: 'border-line text-muted',
        gold: 'border-gold-text/35 bg-gold/10 text-gold-text',
    };
    return <El className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-[0.7rem] tracking-wide ${tones[tone]} ${className}`}>{children}</El>;
}
