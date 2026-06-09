import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const staticDir = path.resolve(__dirname, '..', 'static');

const meta = {
	builtAt: new Date().toISOString()
};

fs.writeFileSync(
	path.join(staticDir, 'build-meta.json'),
	JSON.stringify(meta)
);

console.log(`[build-meta] wrote static/build-meta.json — ${meta.builtAt}`);
