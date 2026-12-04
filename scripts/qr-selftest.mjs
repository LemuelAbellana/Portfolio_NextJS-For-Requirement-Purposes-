// Prints the QR matrix for the site URL as 0/1 rows (1 = dark). Usage: node scripts/qr-selftest.mjs [text] [ecl]
import { qrMatrix, qrSvgPath } from '../src/lib/qr.js';

const text = process.argv[2] ?? 'https://lemuel-abellana.vercel.app';
const ecl = process.argv[3] ?? 'M';
const m = qrMatrix(text, { ecl });
console.log(m.map((row) => row.map((c) => (c ? 1 : 0)).join('')).join('\n'));
console.error(`# ${text} | ecl ${ecl} | ${m.length}×${m.length} (version ${(m.length - 17) / 4}) | path ${qrSvgPath(m).d.length} chars`);
