// Dependency-free QR Code generator (ISO/IEC 18004), modelled on Nayuki's reference design.
// Byte mode (UTF-8), error correction L / M / Q / H, automatic version 1–10, all 8 masks
// evaluated with the standard penalty rules. Pure module: safe on the server and the client.
//
//   qrMatrix(text, { ecl = 'M' })      → boolean[][]  (rows: matrix[y][x], true = dark)
//   qrSvgPath(matrix, { margin = 4 })  → { size, d }   (one SVG path of unit squares, quiet zone included)

const MAX_VERSION = 10;

// Format-info bits for each level (ISO 18004 table 25).
const ECL_FORMAT = { L: 1, M: 0, Q: 3, H: 2 };

// Per-version tables (index = version; index 0 unused). Versions 1–10 only.
const ECC_PER_BLOCK = {
    L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18],
    M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26],
    Q: [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24],
    H: [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28],
};
const NUM_BLOCKS = {
    L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4],
    M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5],
    Q: [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8],
    H: [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8],
};

const bit = (x, i) => ((x >>> i) & 1) !== 0;

// Number of data + ECC modules available in a symbol of this version (everything but function patterns).
function numRawDataModules(ver) {
    let result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
        const numAlign = Math.floor(ver / 7) + 2;
        result -= (25 * numAlign - 10) * numAlign - 55;
        if (ver >= 7) result -= 36;
    }
    return result;
}

const numDataCodewords = (ver, ecl) => Math.floor(numRawDataModules(ver) / 8) - ECC_PER_BLOCK[ecl][ver] * NUM_BLOCKS[ecl][ver];

// ---- Reed–Solomon over GF(2^8), primitive polynomial 0x11D ----
function gfMul(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
        z = (z << 1) ^ ((z >>> 7) * 0x11d);
        z ^= ((y >>> i) & 1) * x;
    }
    return z;
}

function rsDivisor(degree) {
    const result = new Array(degree).fill(0);
    result[degree - 1] = 1; // start with the monomial x^0
    let root = 1;
    for (let i = 0; i < degree; i++) {
        // Multiply the current product by (x - r^i).
        for (let j = 0; j < result.length; j++) {
            result[j] = gfMul(result[j], root);
            if (j + 1 < result.length) result[j] ^= result[j + 1];
        }
        root = gfMul(root, 0x02);
    }
    return result;
}

function rsRemainder(data, divisor) {
    const result = divisor.map(() => 0);
    for (const b of data) {
        const factor = b ^ result.shift();
        result.push(0);
        divisor.forEach((coef, i) => (result[i] ^= gfMul(coef, factor)));
    }
    return result;
}

// Split into blocks, append ECC to each, interleave (ISO 18004 §7.6).
function addEccAndInterleave(data, ver, ecl) {
    const numBlocks = NUM_BLOCKS[ecl][ver];
    const blockEccLen = ECC_PER_BLOCK[ecl][ver];
    const rawCodewords = Math.floor(numRawDataModules(ver) / 8);
    const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
    const shortBlockLen = Math.floor(rawCodewords / numBlocks);

    const divisor = rsDivisor(blockEccLen);
    const blocks = [];
    for (let i = 0, k = 0; i < numBlocks; i++) {
        const dat = data.slice(k, k + shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1));
        k += dat.length;
        const ecc = rsRemainder(dat, divisor);
        if (i < numShortBlocks) dat.push(0); // placeholder so all blocks have equal length
        blocks.push(dat.concat(ecc));
    }

    const result = [];
    for (let i = 0; i < blocks[0].length; i++) {
        blocks.forEach((block, j) => {
            // Skip the padding cell of short blocks.
            if (i !== shortBlockLen - blockEccLen || j >= numShortBlocks) result.push(block[i]);
        });
    }
    return result;
}

// ---- Data encoding (byte mode) ----
function encodeData(bytes, ecl) {
    let ver = 1;
    for (; ver <= MAX_VERSION; ver++) {
        const ccBits = ver <= 9 ? 8 : 16;
        if (bytes.length < 1 << ccBits && 4 + ccBits + bytes.length * 8 <= numDataCodewords(ver, ecl) * 8) break;
    }
    if (ver > MAX_VERSION) throw new RangeError('qr: text too long for version 10');

    const bits = [];
    const append = (val, len) => {
        for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    append(0b0100, 4); // byte mode
    append(bytes.length, ver <= 9 ? 8 : 16);
    bytes.forEach((b) => append(b, 8));

    const capacity = numDataCodewords(ver, ecl) * 8;
    append(0, Math.min(4, capacity - bits.length)); // terminator
    append(0, (8 - (bits.length % 8)) % 8); // byte align
    for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) append(pad, 8);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) codewords.push(bits.slice(i, i + 8).reduce((acc, b) => (acc << 1) | b, 0));
    return { ver, codewords };
}

// ---- Matrix construction ----
function alignmentPositions(ver, size) {
    if (ver === 1) return [];
    const numAlign = Math.floor(ver / 7) + 2;
    const step = Math.floor((ver * 8 + numAlign * 3 + 5) / (numAlign * 4 - 4)) * 2;
    const result = [6];
    for (let pos = size - 7; result.length < numAlign; pos -= step) result.splice(1, 0, pos);
    return result;
}

const MASKS = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

function build(ver, ecl, data) {
    const size = ver * 4 + 17;
    const modules = Array.from({ length: size }, () => new Array(size).fill(false));
    const isFn = Array.from({ length: size }, () => new Array(size).fill(false));
    const setFn = (x, y, dark) => {
        modules[y][x] = dark;
        isFn[y][x] = true;
    };

    // Timing patterns.
    for (let i = 0; i < size; i++) {
        setFn(6, i, i % 2 === 0);
        setFn(i, 6, i % 2 === 0);
    }

    // Finder patterns + separators (9×9 area, clipped at the edges).
    const finder = (cx, cy) => {
        for (let dy = -4; dy <= 4; dy++) {
            for (let dx = -4; dx <= 4; dx++) {
                const x = cx + dx;
                const y = cy + dy;
                if (x < 0 || x >= size || y < 0 || y >= size) continue;
                const dist = Math.max(Math.abs(dx), Math.abs(dy));
                setFn(x, y, dist !== 2 && dist !== 4);
            }
        }
    };
    finder(3, 3);
    finder(size - 4, 3);
    finder(3, size - 4);

    // Alignment patterns (not overlapping the three finders).
    const align = alignmentPositions(ver, size);
    const n = align.length;
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
            for (let dy = -2; dy <= 2; dy++) {
                for (let dx = -2; dx <= 2; dx++) setFn(align[i] + dx, align[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
            }
        }
    }

    // Format bits (also reserves their modules; redrawn with the real mask later).
    const drawFormat = (mask) => {
        const dat = (ECL_FORMAT[ecl] << 3) | mask;
        let rem = dat;
        for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        const bits = ((dat << 10) | rem) ^ 0x5412;
        // First copy, around the top-left finder.
        for (let i = 0; i <= 5; i++) setFn(8, i, bit(bits, i));
        setFn(8, 7, bit(bits, 6));
        setFn(8, 8, bit(bits, 7));
        setFn(7, 8, bit(bits, 8));
        for (let i = 9; i < 15; i++) setFn(14 - i, 8, bit(bits, i));
        // Second copy, split between top-right and bottom-left finders.
        for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, bit(bits, i));
        for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, bit(bits, i));
        setFn(8, size - 8, true); // the always-dark module
    };
    drawFormat(0);

    // Version information (v7+).
    if (ver >= 7) {
        let rem = ver;
        for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
        const bits = (ver << 12) | rem;
        for (let i = 0; i < 18; i++) {
            const a = size - 11 + (i % 3);
            const b = Math.floor(i / 3);
            setFn(a, b, bit(bits, i));
            setFn(b, a, bit(bits, i));
        }
    }

    // Codewords in the zig-zag order (two-module columns, right to left, skipping the timing column).
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vert = 0; vert < size; vert++) {
            for (let j = 0; j < 2; j++) {
                const x = right - j;
                const upward = ((right + 1) & 2) === 0;
                const y = upward ? size - 1 - vert : vert;
                if (!isFn[y][x] && i < data.length * 8) {
                    modules[y][x] = bit(data[i >>> 3], 7 - (i & 7));
                    i++;
                }
                // Remaining (remainder-bit) modules stay light (0).
            }
        }
    }

    const applyMask = (m) => {
        const fn = MASKS[m];
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) if (!isFn[y][x] && fn(x, y)) modules[y][x] = !modules[y][x];
        }
    };

    let best = 0;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
        applyMask(m);
        drawFormat(m);
        const score = penalty(modules);
        if (score < bestScore) {
            best = m;
            bestScore = score;
        }
        applyMask(m); // XOR again = undo
    }
    applyMask(best);
    drawFormat(best);
    return modules;
}

// ---- Penalty rules N1–N4 (ISO 18004 §7.8.3) ----
const FINDER_LIKE = [
    [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0],
    [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1],
];

function penalty(modules) {
    const size = modules.length;
    let score = 0;
    const lines = [];
    for (let y = 0; y < size; y++) lines.push(modules[y]);
    for (let x = 0; x < size; x++) lines.push(modules.map((row) => row[x]));

    for (const line of lines) {
        // N1: runs of 5+ same-coloured modules.
        let run = 1;
        for (let k = 1; k <= size; k++) {
            if (k < size && line[k] === line[k - 1]) run++;
            else {
                if (run >= 5) score += 3 + (run - 5);
                run = 1;
            }
        }
        // N3: 1:1:3:1:1 finder-like pattern with 4 light modules on one side.
        for (let k = 0; k + 11 <= size; k++) {
            for (const pat of FINDER_LIKE) {
                let match = true;
                for (let t = 0; t < 11 && match; t++) if (line[k + t] !== (pat[t] === 1)) match = false;
                if (match) score += 40;
            }
        }
    }

    // N2: 2×2 blocks of one colour.
    for (let y = 0; y < size - 1; y++) {
        for (let x = 0; x < size - 1; x++) {
            const c = modules[y][x];
            if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) score += 3;
        }
    }

    // N4: balance of dark modules (10 points per 5% away from 50%).
    let dark = 0;
    for (const row of modules) for (const c of row) if (c) dark++;
    const total = size * size;
    const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    score += Math.max(0, k) * 10;
    return score;
}

export function qrMatrix(text, { ecl = 'M' } = {}) {
    const level = ECL_FORMAT[ecl] === undefined ? 'M' : ecl;
    const bytes = Array.from(new TextEncoder().encode(String(text)));
    const { ver, codewords } = encodeData(bytes, level);
    return build(ver, level, addEccAndInterleave(codewords, ver, level));
}

// One path for all dark modules; horizontal runs are merged into single rectangles.
export function qrSvgPath(matrix, { margin = 4 } = {}) {
    const n = matrix.length;
    let d = '';
    for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
            if (!matrix[y][x]) continue;
            let w = 1;
            while (x + w < n && matrix[y][x + w]) w++;
            d += `M${x + margin} ${y + margin}h${w}v1h-${w}z`;
            x += w - 1;
        }
    }
    return { size: n + margin * 2, d };
}
