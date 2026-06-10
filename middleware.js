// Basic Auth gate for Herond Metrics dashboard — Vercel Edge Middleware.
// Vercel tự discover file `middleware.js` ở project root và chạy edge-side
// cho mọi request (HTML, JS, parquet, asset). Browser sẽ pop up password
// prompt; sau khi nhập đúng trình duyệt cache Authorization header đến khi
// đóng tab.
//
// Setup ở Vercel:
//   Project → Settings → Environment Variables:
//     - AUTH_PASSWORD = <password muốn dùng>   (mark Secret/Sensitive)

const USERNAME = 'herond';
const REALM = 'Herond Metrics';

export const config = {
	// Match tất cả paths. Vercel cần explicit matcher hoặc default sẽ skip static.
	matcher: '/((?!_next/static|favicon\\.ico).*)'
};

// Paths exempt from Basic Auth — accessible without password.
//
// `/snapshot` là public-facing metrics snapshot (investor / partner / press
// nhận link không cần credential). Để trang render hoàn toàn không bị popup
// xin password trên các sub-resource (JS chunks, WASM, parquet, manifests,
// images), middleware cũng bypass mọi đường dẫn asset bên dưới — Evidence
// emit chúng dưới `/_app/`, `/data/`, `/api/` và mọi extension tĩnh quen
// thuộc. Browser tải `/`, `/wallet`, hoặc bất kỳ route HTML nào khác vẫn
// đụng auth gate.
const PUBLIC_PATH_PREFIXES = ['/snapshot'];
const PUBLIC_ASSET_PREFIXES = ['/_app/', '/data/', '/api/'];
const PUBLIC_ASSET_EXTENSIONS =
	/\.(svg|png|jpg|jpeg|gif|ico|webp|wasm|json|css|js|map|parquet|txt|woff|woff2|ttf|eot)$/i;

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
