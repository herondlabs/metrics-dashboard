import { writeFileSync, mkdirSync } from 'fs';

const info = {
	builtAt: new Date().toISOString(),
	buildId: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local'
};

mkdirSync('static', { recursive: true });
writeFileSync('static/build-info.json', JSON.stringify(info));
console.log('✓ static/build-info.json written:', info);
