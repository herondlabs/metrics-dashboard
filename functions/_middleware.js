// Basic Auth gate for Herond Metrics dashboard.
// CF Pages tự discover file này và chạy middleware cho mọi request (HTML, JS,
// parquet, asset, mọi thứ). Browser sẽ pop up password prompt; sau khi nhập đúng
// trình duyệt cache Authorization header đến khi đóng tab.
//
// Setup ở CF Pages:
//   Settings → Environment variables (Production + Preview):
//     - AUTH_PASSWORD = <password muốn dùng>   (mark Encrypt)
//
// Đổi password: edit env var ở dashboard, trigger redeploy. Browser cache cũ
// vẫn dùng được đến khi user đóng tab → khuyên user logout/restart browser.

const USERNAME = 'herond';
const REALM = 'Herond Metrics';

export const onRequest = async ({ request, env, next }) => {
	if (!env.AUTH_PASSWORD) {
		return new Response('Server misconfiguration: AUTH_PASSWORD env var not set.', {
			status: 500,
			headers: { 'Content-Type': 'text/plain; charset=utf-8' }
		});
	}

	const expected = 'Basic ' + btoa(`${USERNAME}:${env.AUTH_PASSWORD}`);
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

	return next();
};
