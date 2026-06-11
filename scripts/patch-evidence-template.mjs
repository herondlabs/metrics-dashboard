// Patches Evidence's installed template with project-root overrides that
// Evidence's built-in file watcher does NOT sync (e.g. app.html).
//
// Runs as a `postinstall` hook so it executes after every `npm install` —
// including Vercel's clean install on each deploy. Without this, our splash
// screen customization in app.html would be lost every build.
//
// Evidence's own sync mechanism (see node_modules/@evidence-dev/evidence/cli.js)
// already overlays ./pages/, ./static/, ./components/, ./partials/, and a
// project-root app.css *when one is present* — so those don't need patching
// here. This project ships no root app.css today, so +layout.svelte's
// `../app.css` import resolves to Evidence's stock template app.css; all
// custom styling lives in the <style> blocks of +layout.svelte and the pages.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

const overrides = [
	{
		src: path.join(projectRoot, 'app.html'),
		dest: path.join(
			projectRoot,
			'node_modules/@evidence-dev/evidence/template/src/app.html'
		)
	}
];

for (const { src, dest } of overrides) {
	if (!fs.existsSync(src)) {
		console.warn(`[patch-evidence-template] skip: missing ${path.relative(projectRoot, src)}`);
		continue;
	}
	if (!fs.existsSync(path.dirname(dest))) {
		console.warn(
			`[patch-evidence-template] skip: target dir not found ${path.relative(projectRoot, path.dirname(dest))}`
		);
		continue;
	}
	fs.copyFileSync(src, dest);
	console.log(
		`[patch-evidence-template] ${path.relative(projectRoot, src)} → ${path.relative(projectRoot, dest)}`
	);
}
