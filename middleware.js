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

export default function middleware(request) {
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
