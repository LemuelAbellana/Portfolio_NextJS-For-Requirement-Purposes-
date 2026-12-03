'use client';

import { motion, useReducedMotion } from 'motion/react';

/**
 * Fade + slide content in once when it enters the viewport.
 * Under reduced motion it appears immediately (no movement).
 * The same element is rendered on server and client either way, so the
 * server's initial hidden style never mismatches during hydration.
 */
export default function Reveal({ children, as = 'div', delay = 0, y = 24, x = 0, amount = 0.2, className = '', ...rest }) {
    const reduce = useReducedMotion();
    const Tag = motion[as] ?? motion.div;
    const shown = { opacity: 1, y: 0, x: 0 };

    return (
        <Tag
            className={className}
            initial={{ opacity: 0, y, x }}
            {...(reduce ? { animate: shown } : { whileInView: shown, viewport: { once: true, amount } })}
            transition={reduce ? { duration: 0 } : { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
            {...rest}
        >
            {children}
        </Tag>
    );
}
