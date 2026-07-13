/** @type {import('next').NextConfig} */
const nextConfig = {
    // GSAP timelines / intervals in these components are not idempotent under
    // React StrictMode's double-invoke in dev, so we disable it to keep the
    // animations behaving exactly like the original Svelte site.
    reactStrictMode: false,
};

export default nextConfig;
