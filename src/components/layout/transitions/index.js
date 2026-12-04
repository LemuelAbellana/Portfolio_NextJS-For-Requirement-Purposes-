import cube from './cube';
import blinds from './blinds';
import portal from './portal';
import tiles from './tiles';
import flip from './flip';

// Route transition variants (contract: .agent-brief.md → "Route transitions — shared contract").
export const variants = [cube, blinds, portal, tiles, flip].filter(Boolean);

const byName = Object.fromEntries(variants.map((v) => [v.name, v]));
const under = (pathname, base) => pathname === base || pathname.startsWith(`${base}/`);

// Destination pathname → variant. Anything unlisted (/, /ask, …) gets the portal.
export function variantFor(pathname = '/') {
    if (under(pathname, '/projects')) return byName.cube ?? byName.portal;
    if (under(pathname, '/leadership')) return byName.blinds ?? byName.portal;
    if (under(pathname, '/achievements-gallery')) return byName.tiles ?? byName.portal;
    if (under(pathname, '/card')) return byName.flip ?? byName.portal;
    return byName.portal ?? variants[0];
}
