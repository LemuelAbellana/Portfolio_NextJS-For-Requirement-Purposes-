import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const nextBin = require.resolve('next/dist/bin/next');

/**
 * Node 27 alpha creates `req.headers` with a null prototype, which breaks
 * Next.js internal `hasOwnProperty` calls. When launched under such a runtime,
 * delegate to a stable nvm Node installation if one is available.
 */
function pickNode() {
    if (Object.getPrototypeOf(new http.IncomingMessage(null).headers) !== null) {
        return process.execPath;
    }
    const nvmDir = process.env.NVM_DIR || path.join(os.homedir(), '.nvm');
    const versionsDir = path.join(nvmDir, 'versions', 'node');
    if (fs.existsSync(versionsDir)) {
        const candidates = fs
            .readdirSync(versionsDir)
            .filter((v) => !v.includes('-alpha') && !v.includes('-nightly') && !v.startsWith('v27.'))
            .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
        for (const ver of candidates) {
            const bin = path.join(versionsDir, ver, 'bin', 'node');
            if (fs.existsSync(bin)) return bin;
        }
    }
    return process.execPath;
}

const nodeBin = pickNode();
const env = {
    ...process.env,
    PATH: `${path.dirname(nodeBin)}${path.delimiter}${process.env.PATH || ''}`,
};

const child = spawn(nodeBin, [nextBin, ...process.argv.slice(2)], { stdio: 'inherit', env });
for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => child.kill(sig));
}
child.on('exit', (code, signal) => {
    process.exit(signal ? 1 : (code ?? 0));
});
