'use client';

import { ArrowLeft } from 'lucide-react';
import { goTo } from '@/components/layout/PageTransition';

// Editorial breadcrumb for sub-pages: (←) Home / {section}.
// Plain left clicks run the 3D route transition back to the matching home section;
// modified / middle clicks are left to the browser (new tab etc.), like the Navbar.
export default function BackLink({ href = '/', section, className = '' }) {
    const onClick = (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        goTo(href, 'Home');
    };

    return (
        <nav aria-label="Breadcrumb" className={className}>
            <ol className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-[0.22em]">
                <li>
                    <a href={href} onClick={onClick} className="group -ml-1 inline-flex min-h-11 items-center gap-3 rounded-full pl-1 pr-2 text-text">
                        <span
                            aria-hidden="true"
                            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line transition-colors duration-200 group-hover:border-text/40 group-focus-visible:border-text/40"
                        >
                            <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0" />
                        </span>
                        <span className="underline decoration-transparent decoration-1 underline-offset-[6px] transition-colors duration-200 group-hover:decoration-gold">
                            <span className="sr-only">Back to </span>Home
                        </span>
                    </a>
                </li>
                {section && (
                    <li className="flex items-center gap-3 text-muted">
                        <span aria-hidden="true">/</span>
                        <span aria-current="page">{section}</span>
                    </li>
                )}
            </ol>
        </nav>
    );
}
