import { readFile } from 'node:fs/promises';
import path from 'node:path';

// Mirrors the Laravel `/download-cv` route: streams the CV PDF as an
// attachment download rather than opening it inline.
const FILE_NAME = '[ABELLANA]CurriculumVitae.pdf';

export async function GET() {
    try {
        const filePath = path.join(process.cwd(), 'public', FILE_NAME);
        const file = await readFile(filePath);

        return new Response(file, {
            status: 200,
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': `attachment; filename="${FILE_NAME}"`,
                'Content-Length': String(file.length),
            },
        });
    } catch {
        return new Response('Not Found', { status: 404 });
    }
}
