// Print files for the physical NFC card, matching /card. Run: node scripts/nfc-card.mjs
// Needs Google Chrome, pdftoppm and internet (Google Fonts). Output: print/nfc-card/
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { qrMatrix, qrSvgPath } from '../src/lib/qr.js';
import { siteUrl } from '../src/data/site.js';
import { profile } from '../src/data/profile.js';
import { playerCard } from '../src/data/hero.js';

const logoSrc = readFileSync(new URL('../src/components/ui/Logo.jsx', import.meta.url), 'utf8');
const logoPath = (name) => logoSrc.match(new RegExp(`${name} = '([^']+)'`))[1];
const logo = `<path fill="#7a4cc2" d="${logoPath('LOGO_INK_D')}"/><path fill="#fdb927" d="${logoPath('LOGO_ACCENT_D')}"/>`;

// Same QR as CardView: ECL Q with a centre knock-out for the logo.
const matrix = qrMatrix(siteUrl, { ecl: 'Q' }).map((row) => row.slice());
const k = Math.round(matrix.length * 0.3) | 1;
const start = (matrix.length - k) / 2;
for (let y = start; y < start + k; y++) for (let x = start; x < start + k; x++) matrix[y][x] = false;
const { size, d } = qrSvgPath(matrix, { margin: 4 });
const t = { x: start + 5, y: start + 5, s: k - 2 };

const names = profile.name.split(' ');
const last = names.pop();
const waves = '<svg class="waves" viewBox="0 0 24 24" fill="none" stroke="#fdb927" stroke-width="2" stroke-linecap="round"><path d="M6 8.5a6 6 0 0 1 0 7"/><path d="M10 6a10 10 0 0 1 0 12"/><path d="M14 3.5a14 14 0 0 1 0 17"/></svg>';

// CR80 card, portrait: 53.98 × 85.6 mm, plus 3 mm bleed on every side.
// Small text and the court lines are larger/lighter than on screen so they survive printing;
// the dashed arc stops above the name to keep the small text clean.
const html = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;600&family=JetBrains+Mono:wght@500&display=block">
<style>
@page { size: 59.98mm 91.6mm; margin: 0 }
* { box-sizing: border-box; margin: 0 }
body { -webkit-print-color-adjust: exact; print-color-adjust: exact; color: #f5f3ee; font-family: Inter }
.side { position: relative; width: 59.98mm; height: 91.6mm; padding: 8.5mm; overflow: hidden; display: flex; flex-direction: column; background: #111 }
.side + .side { break-before: page }
.front { background: radial-gradient(80% 55% at 0% 0%, rgb(85 37 131 / .5), transparent 70%), #111 }
.back { background: radial-gradient(80% 55% at 100% 100%, rgb(85 37 131 / .5), transparent 70%), #111; align-items: center; text-align: center }
.court { position: absolute; inset: 0; width: 100%; height: 100% }
.row { position: relative; display: flex; justify-content: space-between; align-items: center }
.mono { font: 500 5.6pt/1.3 'JetBrains Mono'; letter-spacing: .14em; text-transform: uppercase }
.gold { color: #fdb927 } .soft { color: #c4c4c4 }
.waves { width: 3.4mm; height: 3.4mm; vertical-align: -1mm; margin-right: 1mm }
.name { position: relative; margin-top: auto; font: 400 11.4mm/.98 Anton; text-transform: uppercase; letter-spacing: -.01em }
.name span { display: block }
.title { position: relative; margin-top: 3mm; font-size: 7.4pt; font-weight: 600 }
.cred { position: relative; margin-top: 1mm; font-size: 5.8pt; line-height: 1.45 }
.rule { position: relative; height: .6mm; margin: 3mm 0 2.6mm; background: linear-gradient(#fdb927 50%, #7a4cc2 50%) }
.qr { display: block; width: 100%; margin: auto 0; border-radius: 2.4mm; background: #fff }
.url { font: 500 7pt/1.3 'JetBrains Mono' }
</style>
<section class="side front">
<svg class="court" viewBox="0 0 200 320" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#3d3547" stroke-width="1.2"><circle cx="200" cy="120" r="70"/><path d="M200 50H130V190H200"/><path d="M200-30A150 150 0 0 0 51 137" stroke-dasharray="4 6"/></svg>
<div class="row"><svg width="9mm" height="9mm" viewBox="0 0 64 64">${logo}</svg></div>
<p class="name">${names.join(' ')}<span class="gold">${last}</span></p>
<p class="title">${profile.title.replace('&', '&amp;')}</p>
<p class="cred soft">${playerCard.offer.replace('&', '&amp;')}</p>
<div class="rule"></div>
<div class="row mono"><span class="gold">${waves}Tap or scan</span><span class="soft">${playerCard.baseValue}</span></div>
</section>
<section class="side back">
<p class="mono gold">Scan to open</p>
<svg class="qr" viewBox="0 0 ${size} ${size}"><path d="${d}" fill="#0a0a0a" shape-rendering="crispEdges"/><rect x="${t.x}" y="${t.y}" width="${t.s}" height="${t.s}" rx="${t.s * 0.2}" fill="#0a0a0a"/><svg x="${t.x + t.s * 0.14}" y="${t.y + t.s * 0.14}" width="${t.s * 0.72}" height="${t.s * 0.72}" viewBox="0 0 64 64">${logo}</svg></svg>
<p class="url">${siteUrl.replace('https://', '')}</p>
<p class="mono soft" style="margin-top:1.4mm">Or tap with your phone</p>
</section>`;

const out = resolve(import.meta.dirname, '../print/nfc-card');
mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'nfc-card-'));
try {
    const page = join(tmp, 'card.html');
    const pdf = join(out, 'nfc-card.pdf');
    writeFileSync(page, html);
    execFileSync('google-chrome', ['--headless=new', `--user-data-dir=${tmp}/profile`, '--no-pdf-header-footer', '--virtual-time-budget=10000', `--print-to-pdf=${pdf}`, pathToFileURL(page).href], { stdio: 'ignore' });
    for (const [n, side] of [[1, 'front'], [2, 'back']])
        execFileSync('pdftoppm', ['-r', '600', '-png', '-singlefile', '-f', n, '-l', n, pdf, join(out, side)].map(String));
} finally {
    rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
console.log(`Saved to ${out}`);
