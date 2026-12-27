'use client';

import { useEffect, useRef } from 'react';

/** While `open`, the phone's back button / back swipe closes the overlay instead of leaving the page. */
export function useBackToClose(open, onClose) {
    const close = useRef(onClose);
    useEffect(() => {
        close.current = onClose;
    });
    useEffect(() => {
        if (!open) return;
        // Copy Next's own history state, so its router treats both entries as the same page.
        window.history.pushState({ ...window.history.state, overlay: true }, '');
        const onPop = () => close.current?.();
        window.addEventListener('popstate', onPop);
        return () => {
            window.removeEventListener('popstate', onPop);
            // Closed some other way: drop the extra entry (it is already gone after Back or a link).
            if (window.history.state?.overlay) window.history.back();
        };
    }, [open]);
}
