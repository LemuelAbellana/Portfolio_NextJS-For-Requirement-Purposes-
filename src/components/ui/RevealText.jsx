'use client';

import { Fragment } from 'react';
import { motion, useReducedMotion } from 'motion/react';

/**
 * Word-by-word staggered reveal. The full string stays real DOM text
 * (aria-label on the wrapper + visible words), so it is readable and indexable.
 * Server and client render the same markup; under reduced motion the words
 * simply appear at once (no hydration mismatch, nothing left hidden).
 */
export default function RevealText({ text = '', as = 'h2', className = '', stagger = 0.06, delay = 0, ...rest }) {
    const reduce = useReducedMotion();
    const Tag = as;

    const words = String(text).split(/\s+/).filter(Boolean);
    const trigger = reduce ? { animate: 'visible' } : { whileInView: 'visible', viewport: { once: true, amount: 0.6 } };

    return (
        <Tag className={className} aria-label={text} {...rest}>
            <motion.span
                aria-hidden="true"
                className="inline"
                initial="hidden"
                {...trigger}
                transition={reduce ? { duration: 0 } : { staggerChildren: stagger, delayChildren: delay }}
            >
                {words.map((word, i) => (
                    // The space must sit OUTSIDE the inline-block word box: trailing
                    // whitespace inside an inline-block is collapsed, gluing words together.
                    <Fragment key={`${word}-${i}`}>
                        <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                            <motion.span
                                className="inline-block"
                                variants={{
                                    hidden: { y: '110%', opacity: 0 },
                                    visible: { y: '0%', opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
                                }}
                            >
                                {word}
                            </motion.span>
                        </span>
                        {i < words.length - 1 ? ' ' : null}
                    </Fragment>
                ))}
            </motion.span>
        </Tag>
    );
}
