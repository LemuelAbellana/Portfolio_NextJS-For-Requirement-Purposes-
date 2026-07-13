'use client';

// The faint background grid "breathing" zoom is now driven entirely by a pure
// CSS @keyframes animation (grid-breathe) in globals.css, which the browser can
// run on the compositor without any per-frame JavaScript. This component no
// longer needs a requestAnimationFrame loop; it is kept as a no-op so existing
// imports in the layout continue to resolve.
export default function GridZoomController() {
    return null;
}
