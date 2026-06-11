// Basic Auth gate for the Herond Metrics dashboard — Vercel Edge Middleware.
// Vercel auto-discovers `middleware.js` at the project root and runs it
// edge-side for every request (HTML, JS, parquet, asset). The browser pops a
// password prompt; once entered correctly it caches the Authorization header
// until the tab is closed.
//
// Setup on Vercel:
//   Project → Settings → Environment Variables:
//     - AUTH_PASSWORD = <password to use>   (mark Secret/Sensitive)

const USERNAME = 'herond';
const REALM = 'Herond Metrics';

export const config = {
	// Match all paths. Vercel needs an explicit matcher, or the default skips static assets.
	matcher: '/((?!favicon\\.ico).*)'
};

// Paths exempt from Basic Auth — accessible without a password.
//
// `/snapshot` is the public-facing metrics snapshot (investors / partners /
// press get the link without credentials). So the page renders without a
// password prompt on any sub-resource (JS chunks, WASM, parquet, manifests,
// images), the middleware also bypasses every asset path below — Evidence
// emits them under `/_app/`, `/data/`, `/api/` and the usual static
// extensions. Loading `/`, `/wallet`, or any other HTML route still hits the
// auth gate.
//
// NOTE: this asset bypass currently exposes the parquet/JSON for the gated
// `/` and `/wallet` pages too (Evidence emits all page data under `/data/`).
// See REFACTOR_PLAN.md "M10 — SECURITY" before tightening.
const PUBLIC_PATH_PREFIXES = ['/snapshot'];
const PUBLIC_ASSET_PREFIXES = ['/_app/', '/data/', '/api/'];
const PUBLIC_ASSET_EXTENSIONS =
	/\.(svg|png|jpg|jpeg|gif|ico|webp|wasm|json|css|js|map|parquet|txt|woff|woff2|ttf|eot|webmanifest)$/i;

function isPublicPath(pathname) {
	const matchesSnapshot = PUBLIC_PATH_PREFIXES.some(
		(prefix) =>
			pathname === prefix ||
			pathname.startsWith(prefix + '/') ||
			pathname.startsWith(prefix + '.')
	);
	if (matchesSnapshot) return true;

	if (PUBLIC_ASSET_PREFIXES.some((p) => pathname.startsWith(p))) return true;
	if (PUBLIC_ASSET_EXTENSIONS.test(pathname)) return true;

	return false;
}

export default function middleware(request) {
	const { pathname } = new URL(request.url);

	// Public paths bypass auth gate entirely.
	if (isPublicPath(pathname)) return undefined;

	const password = process.env.AUTH_PASSWORD;

	if (!password) {
		return new Response('Server misconfiguration: AUTH_PASSWORD env var not set.', {
			status: 500,
			headers: { 'Content-Type': 'text/plain; charset=utf-8' }
		});
	}

	const expected = 'Basic ' + btoa(`${USERNAME}:${password}`);
	const provided = request.headers.get('Authorization');

	if (provided !== expected) {
		return new Response('Authentication required.', {
			status: 401,
			headers: {
				'WWW-Authenticate': `Basic realm="${REALM}", charset="UTF-8"`,
				'Content-Type': 'text/plain; charset=utf-8',
				'Cache-Control': 'no-store'
			}
		});
	}

	// Allow request to continue (Vercel: returning undefined = pass-through).
	return undefined;
}
