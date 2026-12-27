'use client';

import { Fragment, useRef } from 'react';
import { useInView } from 'motion/react';

/**
 * Word-by-word staggered reveal. The full string stays real DOM text
 * (aria-label on the wrapper + visible words), so it is readable and indexable.
 * CSS transitions on transform and opacity, so the browser runs them off the main
 * thread; under reduced motion globals.css makes them instant.
 */
export default function RevealText({ text = '', as = 'h2', className = '', stagger = 0.06, delay = 0, ...rest }) {
    const ref = useRef(null);
    const shown = useInView(ref, { once: true, amount: 0.6 });
    const Tag = as;

    const words = String(text).split(/\s+/).filter(Boolean);

    return (
        <Tag ref={ref} className={className} aria-label={text} {...rest}>
            <span aria-hidden="true">
                {words.map((word, i) => (
                    // The space must sit OUTSIDE the inline-block word box: trailing
                    // whitespace inside an inline-block is collapsed, gluing words together.
                    <Fragment key={`${word}-${i}`}>
                        <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                            <span
                                className={`inline-block transition-[translate,opacity] duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:delay-0! ${shown ? '' : 'translate-y-[110%] opacity-0'}`}
                                style={{ transitionDelay: `${delay + i * stagger}s` }}
                            >
                                {word}
                            </span>
                        </span>
                        {i < words.length - 1 ? ' ' : null}
                    </Fragment>
                ))}
            </span>
        </Tag>
    );
}
